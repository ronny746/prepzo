import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lms/features/courses/data/models/course_model.dart';
import 'package:lms/features/courses/presentation/widgets/shakti_planner.dart';

void main() {
  test('planner is shown only for the Josh / Shakti JEE series', () {
    bool shows(String name, {String? tag, String? target}) => isShaktiCourse(
      CourseModel(id: 'x', name: name, tag: tag, targetExam: target),
    );
    expect(shows('Josh Test Series: JEE Main 2027'), isTrue);
    expect(shows('Shakti Test Series: JEE Main 2027'), isTrue);
    expect(shows('JEE 2027', tag: 'SHAKTI'), isTrue);
    expect(shows('Josh Test Series', target: 'IIT-JEE'), isTrue);
    // The NEET course is also called Josh but must not get the JEE planner.
    expect(shows('Josh Test Series: NEET Main 2027', target: 'NEET'), isFalse);
    expect(shows('NEET Crash Course'), isFalse);
  });

  // A small phone (320dp) with the system font at 130% must not overflow.
  testWidgets('planner fits a narrow phone with large text', (tester) async {
    tester.view.physicalSize = const Size(320 * 3, 640 * 3);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      const MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(
            size: Size(320, 640),
            textScaler: TextScaler.linear(1.3),
          ),
          child: Scaffold(
            body: SingleChildScrollView(
              padding: EdgeInsets.all(16),
              child: ShaktiPlanner(),
            ),
          ),
        ),
      ),
    );

    expect(tester.takeException(), isNull);
    expect(find.text('Six levels of preparation'), findsOneWidget);
    expect(find.text('Final full mock'), findsOneWidget);
  });
}
