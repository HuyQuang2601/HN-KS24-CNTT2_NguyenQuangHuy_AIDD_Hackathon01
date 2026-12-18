package com.lenshub.controller;

import com.lenshub.dto.ReturnReport;
import com.lenshub.service.RentalService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reports")
public class ReportController {
  private final RentalService rentals;

  public ReportController(RentalService rentals) {
    this.rentals = rentals;
  }

  @GetMapping("/returns")
  public ReturnReport returns(
      @RequestParam(required = false) String from,
      @RequestParam(required = false) String to) {
    return rentals.returnReport(from, to);
  }
}
