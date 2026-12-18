package com.lenshub.controller;

import com.lenshub.dto.CreateRentalRequest;
import com.lenshub.dto.ExtendRentalRequest;
import com.lenshub.model.Rental;
import com.lenshub.service.RentalService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/rentals")
public class RentalController {
  private final RentalService rentalService;

  public RentalController(RentalService rentalService) {
    this.rentalService = rentalService;
  }

  @GetMapping
  public Map<String, List<Rental>> listRentals(
      @RequestParam(required = false) String status,
      @RequestParam(required = false) String category,
      @RequestParam(required = false) String date) {
    return Map.of("rentals", rentalService.listRentals(status, category, date));
  }

  @PostMapping("/{id}/pickup")
  public Map<String, Rental> pickUp(@PathVariable Long id) {
    return Map.of("rental", rentalService.pickUp(id));
  }

  @GetMapping("/{id}")
  public Map<String, Object> detail(@PathVariable Long id) {
    return rentalService.detail(id);
  }

  @PostMapping("/{id}/extend")
  public Map<String, Object> extend(@PathVariable Long id, @RequestBody ExtendRentalRequest request) {
    return rentalService.extend(id, request.newEndDate());
  }

  @PostMapping
  public ResponseEntity<Map<String, Rental>> createRental(@RequestBody CreateRentalRequest request) {
    Rental created = rentalService.createRental(request);
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("rental", created));
  }
}
