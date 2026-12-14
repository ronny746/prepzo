import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/features/authentication/presentation/bloc/auth_bloc.dart';
import 'package:lms/features/exams/data/repositories/exams_repository.dart';
import 'package:lms/features/exams/presentation/cubit/parent_exam_analysis_cubit.dart';
import 'package:lms/features/exams/presentation/widgets/exam_analysis_view.dart';
import 'package:lms/l10n/app_localizations.dart';

/// Result of one submitted test, for the student or (with [childId]) a parent.
class ParentExamAnalysisScreen extends StatelessWidget {
  const ParentExamAnalysisScreen({
    super.key,
    required this.examId,
    this.childId,
  });

  final String examId;
  final String? childId;

  void _load(BuildContext context, ParentExamAnalysisCubit cubit) =>
      cubit.loadAnalysis(
        context.read<AuthBloc>().state.session?.accessToken ?? '',
        examId,
        childId: childId,
      );

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    return BlocProvider(
      create: (context) {
        final cubit = ParentExamAnalysisCubit(
          examsRepository: context.read<ExamsRepository>(),
        );
        _load(context, cubit);
        return cubit;
      },
      child: Scaffold(
        backgroundColor: AppTheme.page(context),
        appBar: AppBar(title: Text(l.analysisTitle)),
        body: BlocBuilder<ParentExamAnalysisCubit, ParentExamAnalysisState>(
          builder: (context, state) {
            final analysis = state.analysis;
            if (analysis != null) {
              return ExamAnalysisView(
                analysis: analysis,
                practiceExamId: childId == null ? examId : null,
              );
            }
            if (state.status != ParentExamAnalysisStatus.failure) {
              return const Center(child: CircularProgressIndicator());
            }
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      state.error ?? l.analysisLoadFailed,
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 12),
                    OutlinedButton(
                      onPressed: () => _load(
                        context,
                        context.read<ParentExamAnalysisCubit>(),
                      ),
                      child: Text(l.revisionRetry),
                    ),
                  ],
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}
