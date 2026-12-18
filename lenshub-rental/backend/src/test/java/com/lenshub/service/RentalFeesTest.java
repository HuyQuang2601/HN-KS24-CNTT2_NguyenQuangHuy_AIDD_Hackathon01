package com.lenshub.service;

import static org.junit.jupiter.api.Assertions.*;

import com.lenshub.dto.ReturnReport;
import com.lenshub.exception.ApiException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class RentalFeesTest {
  @ParameterizedTest
  @CsvSource({"1,101", "2,202", "3,303", "4,384", "5,465", "6,545", "7,626"})
  void extensionRoundsOnlyAfterApplyingBothTiers(int days, int fee) {
    assertEquals(fee, RentalFees.extension(101, days));
  }

  @ParameterizedTest
  @CsvSource({"-1,0", "0,0", "1,51", "2,101", "3,202", "4,303", "5,350"})
  void lateChargeUsesHalfRateThenFullRateUntilDeposit(int days, int fee) {
    assertEquals(fee, RentalFees.late(101, days, 350));
  }

  @Test
  void largeProductsDoNotWrapAround() {
    assertEquals(100, RentalFees.late(1_000_000_000, 6000, 100));
    assertThrows(ApiException.class, () -> RentalFees.extension(1_000_000_000, 7));
  }

  @Test
  void reportRoundsPercentageAndKeepsLongRevenue() {
    assertEquals(0, ReturnReport.of(0, 0, 0).lateRate());
    assertEquals(13, ReturnReport.of(8, 1, 0).lateRate());
    assertEquals(67, ReturnReport.of(3, 2, 0).lateRate());
    assertEquals(3_000_000_000L, ReturnReport.of(4, 1, 3_000_000_000L).revenue());
  }
}
