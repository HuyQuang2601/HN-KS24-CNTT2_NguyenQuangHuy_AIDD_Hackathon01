package com.lenshub.dto;

public record ReturnReport(long returnedCount, long lateCount, int lateRate, long revenue) {
  public static ReturnReport of(long count, long late, long revenue) {
    int percent = count == 0 ? 0 : (int) ((100L * late + count / 2) / count);
    return new ReturnReport(count, late, percent, revenue);
  }
}
