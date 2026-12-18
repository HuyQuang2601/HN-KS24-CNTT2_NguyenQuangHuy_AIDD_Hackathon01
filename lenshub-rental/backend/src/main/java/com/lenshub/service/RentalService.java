package com.lenshub.service;

import com.lenshub.dto.CreateRentalRequest;
import com.lenshub.dto.ReturnReport;
import com.lenshub.exception.ApiException;
import com.lenshub.model.Device;
import com.lenshub.model.DeviceCategory;
import com.lenshub.model.Rental;
import com.lenshub.model.RentalExtension;
import com.lenshub.model.RentalStatus;
import com.lenshub.repository.DeviceRepository;
import com.lenshub.repository.RentalExtensionRepository;
import com.lenshub.repository.RentalRepository;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RentalService {
  public static final int MAX_RENTAL_DAYS = 14;
  private static final int MAX_EXTENSIONS = 2;
  private static final int MAX_EXTRA_DAYS = 7;
  private static final List<RentalStatus> ACTIVE_STATUSES = List.of(RentalStatus.RESERVED, RentalStatus.PICKED_UP);

  private final RentalRepository rentalRepository;
  private final DeviceRepository deviceRepository;
  private final RentalExtensionRepository extensions;
  private final String configuredToday;

  public RentalService(
      RentalRepository rentalRepository,
      DeviceRepository deviceRepository,
      RentalExtensionRepository extensions,
      @Value("${lenshub.today}") String configuredToday) {
    this.rentalRepository = rentalRepository;
    this.deviceRepository = deviceRepository;
    this.extensions = extensions;
    this.configuredToday = configuredToday;
  }

  public LocalDate getToday() {
    return LocalDate.parse(configuredToday);
  }

  public LocalDate parseStrictDate(String rawDate, String fieldName) {
    if (rawDate == null || !rawDate.matches("^\\d{4}-\\d{2}-\\d{2}$")) {
      throw new ApiException(HttpStatus.BAD_REQUEST, fieldName + " must be a valid YYYY-MM-DD date");
    }
    try {
      return LocalDate.parse(rawDate);
    } catch (DateTimeParseException ex) {
      throw new ApiException(HttpStatus.BAD_REQUEST, fieldName + " is not a valid calendar date");
    }
  }

  /** Both periods include their first and last day. */
  public static boolean periodsOverlap(LocalDate startA, LocalDate endA, LocalDate startB, LocalDate endB) {
    return !startA.isAfter(endB) && !startB.isAfter(endA);
  }

  public List<Device> listDevices() {
    return deviceRepository.findAllByOrderByIdAsc();
  }

  public List<Rental> listRentals(String status, String category, String date) {
    return rentalRepository.search(
        parseFilter(RentalStatus.class, status, "status"),
        parseFilter(DeviceCategory.class, category, "category"),
        date == null ? null : parseStrictDate(date, "date"));
  }

  private <T extends Enum<T>> T parseFilter(Class<T> type, String value, String field) {
    if (value == null) return null;
    try {
      return Enum.valueOf(type, value);
    } catch (IllegalArgumentException ex) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid " + field + " filter");
    }
  }

  private Rental lockRental(Long id) {
    return rentalRepository.findForUpdate(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Rental not found"));
  }

  @Transactional
  public Rental pickUp(Long id) {
    Rental rental = lockRental(id);
    if (rental.getStatus() != RentalStatus.RESERVED) {
      throw new ApiException(HttpStatus.CONFLICT, "Only RESERVED rentals can be picked up");
    }
    LocalDate today = getToday();
    if (today.isBefore(rental.getStartDate()) || today.isAfter(rental.getEndDate())) {
      throw new ApiException(HttpStatus.CONFLICT, "Pickup is outside the rental period");
    }
    rental.setStatus(RentalStatus.PICKED_UP);
    return rental;
  }

  @Transactional(readOnly = true)
  public Map<String, Object> detail(Long id) {
    Rental rental = rentalRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Rental not found"));
    return Map.of("rental", rental, "history", extensions.findByRentalIdOrderByIdAsc(id));
  }

  @Transactional
  public Map<String, Object> extend(Long id, String rawEndDate) {
    Rental rental = lockRental(id);
    if (!ACTIVE_STATUSES.contains(rental.getStatus())) {
      throw new ApiException(HttpStatus.CONFLICT, "Only active rentals can be extended");
    }
    LocalDate oldEndDate = rental.getEndDate();
    LocalDate today = getToday();
    if (oldEndDate.isBefore(today)) {
      throw new ApiException(HttpStatus.CONFLICT, "Rental is overdue");
    }
    if (rental.getExtensionCount() >= MAX_EXTENSIONS) {
      throw new ApiException(HttpStatus.CONFLICT, "Maximum of two extensions reached");
    }
    LocalDate newEndDate = parseStrictDate(rawEndDate, "newEndDate");
    int days = (int) ChronoUnit.DAYS.between(oldEndDate, newEndDate);
    if (days < 1 || days > MAX_EXTRA_DAYS) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "An extension must add 1 to 7 days");
    }

    // Check before changing endDate. The original period ends before this interval.
    Device device = rental.getDevice();
    if (hasConflict(device.getId(), oldEndDate.plusDays(1), newEndDate)) {
      throw new ApiException(HttpStatus.CONFLICT, "Device is booked in the additional days");
    }
    int fee = RentalFees.extension(device.getDailyRate(), days);
    int total = RentalFees.amount((long) rental.getExtensionFee() + fee);
    extensions.save(new RentalExtension(rental, newEndDate, days, fee, today));
    rental.setEndDate(newEndDate);
    rental.setExtensionCount(rental.getExtensionCount() + 1);
    rental.setExtensionFee(total);
    return Map.of("rental", rental, "fee", fee, "history", extensions.findByRentalIdOrderByIdAsc(id));
  }

  @Transactional
  public Rental returnRental(Long id, int damageFee) {
    Rental rental = lockRental(id);
    if (rental.getStatus() != RentalStatus.PICKED_UP) {
      throw new ApiException(HttpStatus.CONFLICT, "Only PICKED_UP rentals can be returned");
    }
    LocalDate today = getToday();
    long days = ChronoUnit.DAYS.between(rental.getEndDate(), today);
    int lateFee = RentalFees.late(rental.getDevice().getDailyRate(), days, rental.getDeposit());
    // Early returns release the device but leave the agreed period and fees intact.
    int balance = rental.getDeposit() - lateFee - damageFee;
    rental.setLateFee(lateFee);
    rental.setDamageFee(damageFee);
    rental.setRefundAmount(Math.max(balance, 0));
    rental.setExtraCharge(Math.max(-balance, 0));
    rental.setReturnedDate(today);
    rental.setStatus(RentalStatus.RETURNED);
    return rental;
  }

  public ReturnReport returnReport(String from, String to) {
    LocalDate start = parseStrictDate(from, "from");
    LocalDate end = parseStrictDate(to, "to");
    if (start.isAfter(end)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "from must not be after to");
    }
    var totals = rentalRepository.returnTotals(start, end);
    return ReturnReport.of(totals.getReturnedCount(), totals.getLateCount(), totals.getRevenue());
  }

  private boolean hasConflict(Long deviceId, LocalDate start, LocalDate end) {
    return rentalRepository.findByDeviceIdAndStatusIn(deviceId, ACTIVE_STATUSES).stream()
        .anyMatch(other -> periodsOverlap(start, end, other.getStartDate(), other.getEndDate()));
  }

  @Transactional
  public Rental createRental(CreateRentalRequest request) {
    if (request == null || request.getCustomerName() == null || request.getCustomerName().isBlank()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "customerName is required");
    }
    if (request.getDeviceId() == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "deviceId is required");
    }
    Device device = deviceRepository.findLockedById(request.getDeviceId())
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Device not found"));
    LocalDate startDate = parseStrictDate(request.getStartDate(), "startDate");
    LocalDate endDate = parseStrictDate(request.getEndDate(), "endDate");
    if (startDate.isBefore(getToday())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "startDate cannot be in the past");
    }
    if (endDate.isBefore(startDate)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "endDate cannot be before startDate");
    }
    long days = ChronoUnit.DAYS.between(startDate, endDate) + 1;
    if (days > MAX_RENTAL_DAYS) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "A rental lasts at most 14 days");
    }
    if (hasConflict(device.getId(), startDate, endDate)) {
      throw new ApiException(HttpStatus.CONFLICT, "Device is already rented in this period");
    }

    Rental rental = new Rental();
    rental.setDevice(device);
    rental.setCustomerName(request.getCustomerName().trim());
    rental.setStartDate(startDate);
    rental.setEndDate(endDate);
    rental.setRentalFee(RentalFees.amount(days * device.getDailyRate()));
    rental.setDeposit(device.getDeposit());
    rental.setStatus(RentalStatus.RESERVED);
    return rentalRepository.save(rental);
  }
}
