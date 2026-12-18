package com.lenshub.service;

import com.lenshub.exception.ApiException;
import org.springframework.http.HttpStatus;

final class RentalFees {
  private RentalFees() {}

  static int amount(long value) {
    if (value < 0 || value > Integer.MAX_VALUE) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Amount exceeds supported VND range");
    }
    return (int) value;
  }

  static int extension(int dailyRate, int days) {
    // Accumulate tenths of a daily rate and round once per extension.
    long tenths = 10L * Math.min(days, 3) + 8L * Math.max(days - 3, 0);
    return amount((dailyRate * tenths + 5) / 10);
  }

  static int late(int dailyRate, long days, int deposit) {
    if (days <= 0) return 0;
    long halfDays = Math.min(days, 2) + 2 * Math.max(0, days - 2);
    return (int) Math.min(deposit, (dailyRate * halfDays + 1) / 2);
  }
}
