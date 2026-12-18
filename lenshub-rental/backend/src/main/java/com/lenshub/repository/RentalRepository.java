package com.lenshub.repository;

import com.lenshub.model.Rental;
import com.lenshub.model.DeviceCategory;
import com.lenshub.model.RentalStatus;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface RentalRepository extends JpaRepository<Rental, Long> {
  @Query("""
      select r from Rental r join fetch r.device d
      where (:status is null or r.status = :status)
        and (:category is null or d.category = :category)
        and (:date is null or :date between r.startDate and r.endDate)
      order by r.id
      """)
  List<Rental> search(RentalStatus status, DeviceCategory category, LocalDate date);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select r from Rental r join fetch r.device where r.id = :id")
  Optional<Rental> findForUpdate(Long id);

  List<Rental> findByDeviceIdAndStatusIn(Long deviceId, List<RentalStatus> statuses);
}
