import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lms/core/theme/app_theme.dart';

void main() {
  test('ARKE navy and gold course colours show as Prepzo emerald and amber', () {
    expect(AppTheme.courseColor('#0B132B'), AppTheme.primary);
    expect(AppTheme.courseColor('0b132b'), AppTheme.primary);
    expect(AppTheme.courseColor('#C99A2E'), AppTheme.secondary);
  });

  test('other admin-picked colours are kept', () {
    expect(AppTheme.courseColor('#DC2626'), const Color(0xFFDC2626));
  });

  test('missing or invalid colours use the fallback', () {
    expect(AppTheme.courseColor(null), AppTheme.primary);
    expect(AppTheme.courseColor('#12'), AppTheme.primary);
    expect(AppTheme.courseColor('zzzzzz', fallback: Colors.red), Colors.red);
  });
}
