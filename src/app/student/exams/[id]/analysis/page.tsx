"use client";

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';

import { 
  ArrowLeft, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Award, 
  PlayCircle, 
  Loader2, 
  ChevronDown, 
  ChevronUp, 
  BookOpen, 
  Sparkles, 
  RotateCcw, 
  Eye, 
  EyeOff,
  CheckCircle2,
  HelpCircle,
  Clock
} from 'lucide-react';
import { PageHeader } from '@/components/layout/index.jsx';
import { Card } from '@/components/ui/index.jsx';
import { Button } from '@/components/ui/Button.jsx';
import { studentAPI } from '@/api/index.js';
import toast from 'react-hot-toast';
import { t } from '@/lib/i18n';

export default function ExamAnalysis() {
  const { id } = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [activeSubject, setActiveSubject] = useState('');
  const [generatingDPP, setGeneratingDPP] = useState(false);
  const [remedialDpps, setRemedialDpps] = useState([]);
  const [expandedSubject, setExpandedSubject] = useState(null);
  
  // Solution view modes: 'solutions' (show all options, chosen & correct option + solution) vs 'practice' (interactive self-practice)
  const [viewMode, setViewMode] = useState<'solutions' | 'practice'>('solutions');
  const [practiceState, setPracticeState] = useState<Record<string, { 
    selectedOptionId?: string | null; 
    selectedOptionIds?: string[];
    numericAnswer?: string;
    isRevealed: boolean 
  }>>({});

  const handleGenerateDPP = async (parentSessionId = null, customWeakTopics = null) => {
    try {
      setGeneratingDPP(true);
      
      let weakTopics = [];
      if (customWeakTopics && customWeakTopics.length > 0) {
        weakTopics = customWeakTopics;
      } else if (data?.nestedStats) {
        Object.keys(data.nestedStats).forEach(subject => {
          Object.keys(data.nestedStats[subject]).forEach(topic => {
            const topicAcc = data.topicStats[topic]?.accuracy || 0;
            const isWeak = topicAcc < 50 || data.topicStats[topic]?.status === 'Weak';
            if (isWeak) {
              weakTopics.push({ subject, topic });
            }
          });
        });
      }

      if (weakTopics.length === 0) {
        toast.error("No weak topics found to generate DPP. Great job!");
        setGeneratingDPP(false);
        return;
      }

      // Ensure parentSessionId is only a string/ObjectId, not an event object
      const safeParentSessionId = typeof parentSessionId === 'string' ? parentSessionId : null;

      const targetQuestions = weakTopics.length === 1 ? 5 : Math.max(30, weakTopics.length * 2);

      const res = await studentAPI.generatePracticeSession({
        sessionType: 'DPP',
        subjectTopicPairs: weakTopics,
        numberOfQuestions: targetQuestions,
        linkedExamId: id,
        parentSessionId: safeParentSessionId
      });
      
      if (res.data?.success) {
        toast.success("DPP Generated Successfully!");
        router.push(`/student/practice/${res.data.data._id}/play`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to generate DPP");
      setGeneratingDPP(false);
    }
  };

  useEffect(() => {
    fetchAnalysis();
  }, [id]);

  const fetchAnalysis = async () => {
    try {
      setLoading(true);
      const [analysisRes, dppsRes] = await Promise.all([
        studentAPI.getExamAnalysis(id),
        studentAPI.getRemedialDpps(id).catch(() => ({ data: { data: [] } }))
      ]);
      
      setData(analysisRes.data.data);
      setRemedialDpps(dppsRes.data.data || []);
      
      if (Object.keys(analysisRes.data.data.subjectStats).length > 0) {
        setActiveSubject(Object.keys(analysisRes.data.data.subjectStats)[0]);
      }
      if (analysisRes.data.data.nestedStats && Object.keys(analysisRes.data.data.nestedStats).length > 0) {
        setExpandedSubject(Object.keys(analysisRes.data.data.nestedStats)[0]);
      }
    } catch (error) {
      toast.error('Failed to load exam analysis');
      router.push('/student/exams');
    } finally {
      setLoading(false);
    }
  };

  const handlePracticeSelectOption = (questionId: string, optionId: string) => {
    setPracticeState(prev => ({
      ...prev,
      [questionId]: {
        ...(prev[questionId] || {}),
        selectedOptionId: optionId,
        isRevealed: true
      }
    }));
  };

  const handlePracticeToggleMultiOption = (questionId: string, optionId: string) => {
    setPracticeState(prev => {
      const current = prev[questionId]?.selectedOptionIds || [];
      const updated = current.includes(optionId)
        ? current.filter(id => id !== optionId)
        : [...current, optionId];
      return {
        ...prev,
        [questionId]: {
          ...(prev[questionId] || {}),
          selectedOptionIds: updated
        }
      };
    });
  };

  const handlePracticeNumericChange = (questionId: string, value: string) => {
    setPracticeState(prev => ({
      ...prev,
      [questionId]: {
        ...(prev[questionId] || {}),
        numericAnswer: value
      }
    }));
  };

  const handlePracticeCheckNumeric = (questionId: string) => {
    setPracticeState(prev => ({
      ...prev,
      [questionId]: {
        ...(prev[questionId] || {}),
        isRevealed: true
      }
    }));
  };

  const handlePracticeCheckMulti = (questionId: string) => {
    setPracticeState(prev => ({
      ...prev,
      [questionId]: {
        ...(prev[questionId] || {}),
        isRevealed: true
      }
    }));
  };

  const handleToggleRevealPractice = (questionId: string) => {
    setPracticeState(prev => {
      const current = prev[questionId] || { isRevealed: false };
      return {
        ...prev,
        [questionId]: {
          ...current,
          isRevealed: !current.isRevealed
        }
      };
    });
  };

  const handleResetPracticeQuestion = (questionId: string) => {
    setPracticeState(prev => {
      const updated = { ...prev };
      delete updated[questionId];
      return updated;
    });
  };

  const handleRevealAllInActiveSubject = () => {
    if (!data?.detailedQuestions) return;
    const currentSubjectQuestions = data.detailedQuestions.filter(q => {
      const subjectName = (q.subject && typeof q.subject === 'object') ? q.subject.name : (q.subject || 'General');
      return subjectName === activeSubject;
    });

    setPracticeState(prev => {
      const updated = { ...prev };
      currentSubjectQuestions.forEach(q => {
        updated[q._id] = {
          selectedOptionId: updated[q._id]?.selectedOptionId || null,
          isRevealed: true
        };
      });
      return updated;
    });
    toast.success('All solutions in this subject revealed');
  };

  const handleResetAllInActiveSubject = () => {
    if (!data?.detailedQuestions) return;
    const currentSubjectQuestions = data.detailedQuestions.filter(q => {
      const subjectName = (q.subject && typeof q.subject === 'object') ? q.subject.name : (q.subject || 'General');
      return subjectName === activeSubject;
    });

    setPracticeState(prev => {
      const updated = { ...prev };
      currentSubjectQuestions.forEach(q => {
        delete updated[q._id];
      });
      return updated;
    });
    toast.success('Practice reset for this subject');
  };

  if (loading) {
    return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;
  }

  if (!data) return null;

  const { submission, subjectStats, detailedQuestions, totalMarks, score, nestedStats, timingStats } = data;
  const subjects = Object.keys(subjectStats);
  const formatSeconds = (seconds: number) => {
    const value = Math.max(0, Math.round(Number(seconds) || 0));
    return value >= 60 ? `${Math.floor(value / 60)}m ${value % 60}s` : `${value}s`;
  };

  const activeSubjectQuestions = detailedQuestions.filter(q => {
    const subjectName = (q.subject && typeof q.subject === 'object') ? q.subject.name : (q.subject || 'General');
    return subjectName === activeSubject;
  });

  const timing = timingStats || detailedQuestions.reduce((acc, q) => {
    const seconds = Number(q.studentTimeSeconds || 0);
    if (seconds <= 0) return acc;
    acc.recorded++;
    acc.totalSeconds += seconds;
    if (q.timingCategory === 'TOO_FAST' || (q.attempted && seconds < 10)) acc.tooFast++;
    else if (q.timingCategory === 'TIME_HEAVY' || seconds > 300) acc.timeHeavy++;
    else acc.normal++;
    return acc;
  }, { recorded: 0, tooFast: 0, timeHeavy: 0, normal: 0, totalSeconds: 0 });
  const averageTime = timing.averageSeconds || (timing.recorded ? Math.round(timing.totalSeconds / timing.recorded) : 0);

  return (
    <div className="space-y-6 animate-fade-in p-6">
      <div className="flex items-center gap-4 mb-4">
        <Button variant="outline" icon={ArrowLeft} onClick={() => router.push('/student/exams')}>Back to Exams</Button>
      </div>

      <PageHeader
        title="Exam Analysis"
        subtitle="Detailed breakdown of your performance"
      />

      <div className="space-y-6">
        <Card className="p-6 md:p-8 bg-gradient-to-r from-primary-600 to-primary-800 text-white flex flex-col md:flex-row items-center justify-between shadow-lg">
          <div className="flex items-center gap-6">
            <div className="p-4 bg-white/10 rounded-full shadow-inner">
              <Award className="w-12 h-12 opacity-100 text-white" />
            </div>
            <div className="text-left">
              <h2 className="text-2xl font-bold text-white mb-1">Total Score</h2>
              <p className="opacity-90 text-sm bg-white/20 px-3 py-1 rounded-full inline-block">
                Status: <span className="font-semibold">{submission.status.replace('_', ' ')}</span>
              </p>
            </div>
          </div>
          <div className="mt-6 md:mt-0 flex items-baseline gap-2 bg-black/20 px-8 py-4 rounded-2xl shadow-inner backdrop-blur-sm">
            <span className="text-6xl font-bold">{score}</span>
            <span className="text-2xl font-medium opacity-75">/ {totalMarks}</span>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-5 h-5 text-primary-600" />
            <div>
              <h3 className="text-lg font-bold text-gray-800">Question Timing Analysis</h3>
              <p className="text-xs text-gray-500">Fast answers may indicate guessing/skipping; over 5 minutes may indicate a time-heavy question.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <div className="text-xs font-semibold text-slate-500">Recorded questions</div>
              <div className="text-2xl font-black text-slate-800">{timing.recorded || 0}</div>
            </div>
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3">
              <div className="text-xs font-semibold text-rose-700">Under 10 sec</div>
              <div className="text-2xl font-black text-rose-800">{timing.tooFast || 0}</div>
              <div className="text-[11px] text-rose-700">Possible guess / not read</div>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
              <div className="text-xs font-semibold text-amber-700">Over 5 min</div>
              <div className="text-2xl font-black text-amber-800">{timing.timeHeavy || 0}</div>
              <div className="text-[11px] text-amber-700">Time-heavy questions</div>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
              <div className="text-xs font-semibold text-emerald-700">Average time</div>
              <div className="text-2xl font-black text-emerald-800">{formatSeconds(averageTime)}</div>
              <div className="text-[11px] text-emerald-700">Recorded questions</div>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 border-b pb-4 gap-4">
            <div>
              <h3 className="text-xl font-bold text-gray-800">Comprehensive Performance Breakdown</h3>
              <p className="text-sm text-gray-500 mt-1">Detailed analysis by Subject, Topic, and Difficulty Level. Note: 'Weak' means accuracy &lt; 50%.</p>
            </div>
          </div>
          
          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 pb-4">
            {nestedStats && Object.keys(nestedStats).length > 0 ? (
              Object.keys(nestedStats).map(subject => {
                const isExpanded = expandedSubject === subject;
                return (
                <div key={subject} className={`bg-white rounded-xl border transition-all duration-300 shadow-sm ${isExpanded ? 'border-primary-200 ring-1 ring-primary-100' : 'border-gray-200 hover:border-primary-300'}`}>
                  <div 
                    className={`flex justify-between items-center p-5 cursor-pointer transition-colors ${isExpanded ? 'bg-primary-50/50 rounded-t-xl' : 'rounded-xl'}`}
                    onClick={() => setExpandedSubject(isExpanded ? null : subject)}
                  >
                    <h4 className="text-xl font-bold text-gray-800 flex items-center gap-3">
                      <div className={`w-1.5 h-6 rounded-full transition-colors ${isExpanded ? 'bg-primary-600' : 'bg-gray-300'}`}></div>
                      {subject}
                    </h4>
                    <div className="flex items-center gap-4">
                      <div className="text-sm font-semibold text-gray-600 bg-white border border-gray-200 px-4 py-1.5 rounded-full shadow-sm">
                        Overall Score: <span className={subjectStats[subject]?.score < 0 ? 'text-rose-600' : 'text-primary-600'}>{subjectStats[subject]?.score}</span> / {subjectStats[subject]?.totalMarks}
                      </div>
                      <div className="text-gray-400 bg-gray-50 p-1.5 rounded-full hover:bg-gray-100 hover:text-gray-600 transition-colors">
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </div>
                    </div>
                  </div>
                  {isExpanded && (
                    <div className="p-5 border-t border-gray-100 bg-white rounded-b-xl space-y-4">
                    {Object.keys(nestedStats[subject]).map(topic => {
                      const topicAcc = data.topicStats[topic]?.accuracy || 0;
                      const notAttempted = !data.topicStats[topic]?.attempted;
                      const isWeak = !notAttempted && topicAcc < 50;
                      
                      return (
                        <div key={topic} className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                          <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-200">
                            <h5 className="font-bold text-gray-800 text-lg flex items-center gap-2">
                              {topic}
                              {notAttempted && <span className="text-xs font-semibold bg-gray-100 text-gray-600 px-2 py-0.5 rounded border border-gray-200">{t('analysis.notAttempted')}</span>}
                              {isWeak && <span className="text-[10px] uppercase font-bold bg-rose-100 text-rose-700 px-2 py-0.5 rounded border border-rose-200">Weak</span>}
                            </h5>
                            <span className="text-sm font-bold text-gray-600">Accuracy: <span className={notAttempted ? 'text-gray-500' : isWeak ? 'text-rose-600' : 'text-success-600'}>{notAttempted ? '–' : `${topicAcc}%`}</span></span>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {['Easy', 'Medium', 'Hard'].map(diff => {
                              // Calculate exact stats from detailedQuestions
                              const qs = detailedQuestions.filter(q => {
                                const qSubj = (q.subject && typeof q.subject === 'object') ? q.subject.name : (q.subject || 'General');
                                const qTopic = (q.topic && typeof q.topic === 'object') ? q.topic.name : (q.topic || 'General');
                                const qDiff = q.difficulty || 'Medium';
                                return qSubj === subject && qTopic === topic && qDiff === diff;
                              });

                              let correct = 0;
                              let wrong = 0;
                              let skipped = 0; // visited but not answered
                              let unvisited = 0; // not visited

                              qs.forEach(q => {
                                const ans = q.userAnswer;
                                if (!ans) {
                                  unvisited++;
                                } else if (!(q.attempted ?? ans.status !== 'NOT_ANSWERED')) {
                                  skipped++;
                                } else {
                                  if (q.isCorrect) correct++;
                                  else wrong++;
                                }
                              });
                              
                              const totalQs = qs.length;
                              const colorClass = diff === 'Easy' ? 'bg-success-500 text-success-600' : diff === 'Medium' ? 'bg-amber-500 text-amber-600' : 'bg-rose-500 text-rose-600';
                              
                              return (
                                <div key={diff} className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow flex flex-col justify-between">
                                  <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100">
                                    <span className={`font-bold ${colorClass.split(' ')[1]}`}>{diff} Level</span>
                                    <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">{totalQs} Questions</span>
                                  </div>
                                  
                                  <div className="grid grid-cols-2 gap-2 text-xs font-medium mb-3">
                                    <div className="flex justify-between p-2 rounded bg-success-50 text-success-700">
                                      <span>Correct:</span> <span>{correct}</span>
                                    </div>
                                    <div className="flex justify-between p-2 rounded bg-rose-50 text-rose-700">
                                      <span>Wrong:</span> <span>{wrong}</span>
                                    </div>
                                    <div className="flex justify-between p-2 rounded bg-amber-50 text-amber-700">
                                      <span title="Visited but not answered">Skipped:</span> <span>{skipped}</span>
                                    </div>
                                    <div className="flex justify-between p-2 rounded bg-gray-100 text-gray-600">
                                      <span title="Not visited">Unvisited:</span> <span>{unvisited}</span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  )}
                </div>
              );
            })
            ) : (
              <p className="text-gray-500">No detailed analysis available</p>
            )}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden mt-6">
        {/* Subject Navigation Tabs */}
        <div className="flex border-b overflow-x-auto bg-gray-50/50">
          {subjects.map(sub => (
            <button
              key={sub}
              onClick={() => setActiveSubject(sub)}
              className={`px-6 py-4 font-semibold whitespace-nowrap transition-colors ${activeSubject === sub ? 'border-b-2 border-primary-600 text-primary-600 bg-white shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100/50'}`}
            >
              {sub} ({subjectStats[sub].score} M)
            </button>
          ))}
        </div>

        {/* View Mode Switcher Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b bg-white px-6 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Solution View:</span>
            <div className="inline-flex rounded-xl bg-gray-100 p-1 border border-gray-200 shadow-inner">
              <button
                type="button"
                onClick={() => setViewMode('solutions')}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                  viewMode === 'solutions'
                    ? 'bg-white text-primary-700 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/50'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Full Solutions View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('practice')}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                  viewMode === 'practice'
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/50'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Practice Mode (Self-Test)
              </button>
            </div>
          </div>

          {viewMode === 'practice' ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRevealAllInActiveSubject}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-primary-200 bg-primary-50 text-primary-700 hover:bg-primary-100 transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <Eye className="w-3.5 h-3.5" />
                Reveal All Solutions
              </button>
              <button
                type="button"
                onClick={handleResetAllInActiveSubject}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Subject
              </button>
            </div>
          ) : (
            <div className="text-xs text-gray-500 font-medium">
              Showing all questions with chosen answers, correct solutions & explanations
            </div>
          )}
        </div>

        {/* Informational Banner for Practice Mode */}
        {viewMode === 'practice' && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-200 px-6 py-3 flex items-center gap-3 text-amber-900 text-xs sm:text-sm">
            <Sparkles className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>
              <strong>Practice Mode Active:</strong> Test your understanding! Click on any option to verify your answer and reveal the step-by-step solution.
            </span>
          </div>
        )}

        {/* Questions List */}
        <div className="p-6 space-y-8 bg-gray-50/60">
          {activeSubjectQuestions.map((q, index) => {
            const hasOptions = Array.isArray(q.options) && q.options.length > 0;
            const isIntegerOrNumerical = ['INTEGER', 'NUMERICAL'].includes(q.type) || (!hasOptions && q.correctAnswerText);
            const isMultipleCorrect = q.type === 'MULTIPLE_CORRECT';

            const hasStudentVal = Boolean(q.userAnswer?.numericAnswer) || Boolean(q.userAnswer?.subjectiveAnswerText);
            const hasStudentOptions = Boolean(q.userAnswer?.selectedOptionId) || (Array.isArray(q.userAnswer?.selectedOptionIds) && q.userAnswer.selectedOptionIds.length > 0);
            const isAttempted = q.attempted !== undefined ? q.attempted : (hasStudentVal || hasStudentOptions);
            const isCorrect = q.isCorrect;
            const practice = practiceState[q._id] || { selectedOptionId: null, selectedOptionIds: [], numericAnswer: '', isRevealed: false };

            return (
              <div key={q._id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200/80 transition-all hover:shadow-md">
                {/* Question Top Header */}
                <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-3 mb-4 pb-3 border-b border-gray-100">
                  <div className="flex gap-3 items-start flex-1">
                    <div className="flex flex-col gap-1.5 shrink-0">
                      <span className="bg-primary-50 text-primary-700 font-bold px-3 py-1.5 rounded-lg text-sm whitespace-nowrap border border-primary-100 shadow-xs">
                        Q {index + 1}
                      </span>
                      {q.type && (
                        <span className="text-[10px] font-semibold text-center tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded uppercase">
                          {q.type.replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>
                    <div className="prose max-w-none text-gray-800 text-base font-medium flex-1" dangerouslySetInnerHTML={{ __html: q.questionText }} />
                  </div>
                  <div className="flex flex-wrap sm:flex-col items-start sm:items-end gap-2 shrink-0">
                    <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-md">
                      Marks: +{q.marks} | -{q.negativeMarks}
                    </span>
                    {viewMode === 'solutions' && (
                      <div>
                        {!isAttempted ? (
                          <span className="px-2.5 py-1 bg-amber-50 text-amber-700 text-xs rounded-full font-bold flex items-center gap-1 border border-amber-200">
                            <AlertCircle className="w-3.5 h-3.5"/> Skipped in Exam
                          </span>
                        ) : isCorrect ? (
                          <span className="px-2.5 py-1 bg-success-50 text-success-700 text-xs rounded-full font-bold flex items-center gap-1 border border-success-200">
                            <CheckCircle className="w-3.5 h-3.5"/> Correct in Exam (+{q.marksObtained !== undefined ? q.marksObtained : q.marks})
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-danger-50 text-danger-700 text-xs rounded-full font-bold flex items-center gap-1 border border-danger-200">
                            <XCircle className="w-3.5 h-3.5"/> Incorrect in Exam ({q.marksObtained !== undefined ? q.marksObtained : `-${q.negativeMarks}`})
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Question Time Analytics (in solutions mode) */}
                {viewMode === 'solutions' && (
                  <div className="mb-4 ml-0 sm:ml-11 flex flex-wrap gap-2">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-200/60">
                      Your time: {q.studentTimeSeconds > 0 ? formatSeconds(q.studentTimeSeconds) : 'Not recorded'}
                    </span>
                    <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-800 border border-violet-200/60">
                      Class average: {q.averageTimeSeconds > 0 ? formatSeconds(q.averageTimeSeconds) : 'Not available yet'}
                    </span>
                    {q.timingCategory === 'TOO_FAST' && (
                      <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-800 border border-rose-200">
                        Under 10s: possible guess / not read
                      </span>
                    )}
                    {q.timingCategory === 'TIME_HEAVY' && (
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 border border-amber-200">
                        Over 5m: time-heavy
                      </span>
                    )}
                  </div>
                )}

                {/* Practice Mode Feedback Banner (when revealed) */}
                {viewMode === 'practice' && practice.isRevealed && (
                  <div className="mb-4 ml-0 sm:ml-11">
                    {(isIntegerOrNumerical || q.type === 'FILL_BLANKS' || !hasOptions) ? (
                      (() => {
                        const studentVal = (practice.numericAnswer || '').trim();
                        const expectedVal = (q.correctAnswerText || '').trim();
                        const isNumEqual = !isNaN(Number(studentVal)) && !isNaN(Number(expectedVal)) && Math.abs(Number(studentVal) - Number(expectedVal)) < 0.0001;
                        const isStrEqual = studentVal.toLowerCase() === expectedVal.toLowerCase();
                        const isMatch = studentVal && (isNumEqual || isStrEqual);
                        return isMatch ? (
                          <div className="p-3 bg-success-50 border border-success-200 rounded-xl flex items-center justify-between text-success-800 text-sm font-semibold animate-fade-in">
                            <div className="flex items-center gap-2">
                              <CheckCircle className="w-5 h-5 text-success-600" />
                              <span>🎉 Spot on! Correct answer is {expectedVal}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleResetPracticeQuestion(q._id)}
                              className="text-xs text-success-700 hover:text-success-900 underline flex items-center gap-1 font-bold"
                            >
                              <RotateCcw className="w-3 h-3" /> Practice Again
                            </button>
                          </div>
                        ) : (
                          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-rose-800 text-sm font-semibold animate-fade-in">
                            <div className="flex items-center gap-2">
                              <XCircle className="w-5 h-5 text-rose-600" />
                              <span>Incorrect. Correct answer is <strong>{expectedVal}</strong>.</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleResetPracticeQuestion(q._id)}
                              className="text-xs text-rose-700 hover:text-rose-900 underline flex items-center gap-1 font-bold"
                            >
                              <RotateCcw className="w-3 h-3" /> Try Again
                            </button>
                          </div>
                        );
                      })()
                    ) : isMultipleCorrect ? (
                      (() => {
                        const practiceSelectedIds = practice.selectedOptionIds || [];
                        const correctOptIds = (q.options || []).filter(o => o.isCorrect).map(o => String(o._id || o.id));
                        const isMatch = practiceSelectedIds.length === correctOptIds.length && correctOptIds.every(id => practiceSelectedIds.includes(id));
                        return isMatch ? (
                          <div className="p-3 bg-success-50 border border-success-200 rounded-xl flex items-center justify-between text-success-800 text-sm font-semibold animate-fade-in">
                            <div className="flex items-center gap-2">
                              <CheckCircle className="w-5 h-5 text-success-600" />
                              <span>🎉 Perfect! You selected all correct options!</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleResetPracticeQuestion(q._id)}
                              className="text-xs text-success-700 hover:text-success-900 underline flex items-center gap-1 font-bold"
                            >
                              <RotateCcw className="w-3 h-3" /> Practice Again
                            </button>
                          </div>
                        ) : (
                          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-rose-800 text-sm font-semibold animate-fade-in">
                            <div className="flex items-center gap-2">
                              <XCircle className="w-5 h-5 text-rose-600" />
                              <span>Incorrect combination. The correct options are highlighted in green below.</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleResetPracticeQuestion(q._id)}
                              className="text-xs text-rose-700 hover:text-rose-900 underline flex items-center gap-1 font-bold"
                            >
                              <RotateCcw className="w-3 h-3" /> Try Again
                            </button>
                          </div>
                        );
                      })()
                    ) : practice.selectedOptionId ? (
                      (() => {
                        const selectedOpt = (q.options || []).find(opt => opt._id === practice.selectedOptionId || opt.id === practice.selectedOptionId);
                        const isSelectionCorrect = selectedOpt?.isCorrect;
                        return isSelectionCorrect ? (
                          <div className="p-3 bg-success-50 border border-success-200 rounded-xl flex items-center justify-between text-success-800 text-sm font-semibold animate-fade-in">
                            <div className="flex items-center gap-2">
                              <CheckCircle className="w-5 h-5 text-success-600" />
                              <span>🎉 Spot on! You chose the correct option!</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleResetPracticeQuestion(q._id)}
                              className="text-xs text-success-700 hover:text-success-900 underline flex items-center gap-1 font-bold"
                            >
                              <RotateCcw className="w-3 h-3" /> Practice Again
                            </button>
                          </div>
                        ) : (
                          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-rose-800 text-sm font-semibold animate-fade-in">
                            <div className="flex items-center gap-2">
                              <XCircle className="w-5 h-5 text-rose-600" />
                              <span>Incorrect choice. The correct option is highlighted in green below.</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleResetPracticeQuestion(q._id)}
                              className="text-xs text-rose-700 hover:text-rose-900 underline flex items-center gap-1 font-bold"
                            >
                              <RotateCcw className="w-3 h-3" /> Try Again
                            </button>
                          </div>
                        );
                      })()
                    ) : (
                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between text-blue-800 text-sm font-semibold animate-fade-in">
                        <div className="flex items-center gap-2">
                          <Eye className="w-5 h-5 text-blue-600" />
                          <span>Solution revealed. The correct answer is shown below.</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleResetPracticeQuestion(q._id)}
                          className="text-xs text-blue-700 hover:text-blue-900 underline flex items-center gap-1 font-bold"
                        >
                          <RotateCcw className="w-3 h-3" /> Practice Again
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Answers / Options Area */}
                {(isIntegerOrNumerical || q.type === 'FILL_BLANKS' || !hasOptions) ? (
                  /* Numerical / Integer / Fill in blanks answers */
                  <div className="space-y-4 sm:pl-11">
                    {viewMode === 'solutions' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className={`p-4 rounded-xl border ${!isAttempted ? 'bg-amber-50/60 border-amber-200' : isCorrect ? 'bg-success-50/70 border-success-300 ring-1 ring-success-400' : 'bg-danger-50/70 border-danger-300 ring-1 ring-danger-400'}`}>
                          <div className="text-xs font-semibold text-gray-500 mb-1">Your Submitted Answer</div>
                          <div className="text-xl font-bold text-gray-900">
                            {q.userAnswer?.numericAnswer || q.userAnswer?.subjectiveAnswerText || (
                              <span className="text-sm font-semibold text-amber-700 italic">Not Answered / Skipped</span>
                            )}
                          </div>
                          <div className="mt-2.5">
                            {!isAttempted ? (
                              <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full inline-flex items-center gap-1 border border-amber-300">
                                <AlertCircle className="w-3.5 h-3.5" /> Skipped
                              </span>
                            ) : isCorrect ? (
                              <span className="text-xs font-bold text-success-700 bg-success-100 px-2.5 py-1 rounded-full inline-flex items-center gap-1 border border-success-300">
                                <CheckCircle className="w-3.5 h-3.5" /> Correct (+{q.marksObtained !== undefined ? q.marksObtained : q.marks})
                              </span>
                            ) : (
                              <span className="text-xs font-bold text-danger-700 bg-danger-100 px-2.5 py-1 rounded-full inline-flex items-center gap-1 border border-danger-300">
                                <XCircle className="w-3.5 h-3.5" /> Incorrect ({q.marksObtained !== undefined ? q.marksObtained : `-${q.negativeMarks}`})
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="p-4 rounded-xl border border-success-400 bg-success-50/60 ring-1 ring-success-500/20">
                          <div className="text-xs font-semibold text-success-700 mb-1">Correct Answer / Value</div>
                          <div className="text-xl font-bold text-success-900">
                            {q.correctAnswerText || 'Not specified'}
                          </div>
                          <div className="mt-2.5">
                            <span className="text-xs font-bold text-success-700 bg-success-100 px-2.5 py-1 rounded-full inline-flex items-center gap-1 border border-success-300">
                              <CheckCircle className="w-3.5 h-3.5" /> Official Answer
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Practice Mode for numerical */
                      <div className="p-4 rounded-xl border border-gray-200 bg-white space-y-3">
                        {!practice.isRevealed ? (
                          <div className="space-y-3">
                            <label className="text-xs font-semibold text-gray-700 block">
                              Enter your answer to verify:
                            </label>
                            <div className="flex flex-wrap items-center gap-3">
                              <input
                                type="text"
                                value={practice.numericAnswer || ''}
                                onChange={(e) => handlePracticeNumericChange(q._id, e.target.value)}
                                placeholder="e.g. 25"
                                className="px-3.5 py-2 border border-gray-300 rounded-lg text-sm w-44 focus:ring-2 focus:ring-primary-500 focus:outline-none"
                              />
                              <Button
                                size="sm"
                                onClick={() => handlePracticeCheckNumeric(q._id)}
                                disabled={!practice.numericAnswer?.trim()}
                                className="text-xs"
                              >
                                Check Answer
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                              <div className="text-xs text-gray-500 font-semibold mb-0.5">Your Practice Input:</div>
                              <div className="font-bold text-gray-800">{practice.numericAnswer || 'None'}</div>
                            </div>
                            <div className="p-3 bg-success-50 rounded-lg border border-success-200">
                              <div className="text-xs text-success-700 font-semibold mb-0.5">Correct Answer:</div>
                              <div className="font-bold text-success-800">{q.correctAnswerText || 'Not specified'}</div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  /* Standard Options List (MCQ / MULTIPLE_CORRECT / TRUE_FALSE / etc.) */
                  <div className="space-y-3 sm:pl-11">
                    {q.options.map((opt, optIndex) => {
                      const optionLabel = String.fromCharCode(65 + optIndex); // A, B, C, D...
                      const optIdStr = String(opt._id || opt.id || optIndex);

                      if (viewMode === 'solutions') {
                        const studentSelectedIds = Array.isArray(q.userAnswer?.selectedOptionIds) && q.userAnswer.selectedOptionIds.length > 0
                          ? q.userAnswer.selectedOptionIds.map(id => String(id?._id || id))
                          : (q.userAnswer?.selectedOptionId ? [String(q.userAnswer.selectedOptionId)] : []);
                        
                        const isChosenByStudent = studentSelectedIds.includes(optIdStr);
                        const isActualCorrect = Boolean(opt.isCorrect);

                        let containerStyle = 'border-gray-200 bg-white hover:border-gray-300';
                        let labelStyle = 'bg-gray-100 text-gray-700 border-gray-300';
                        let badge = null;

                        if (isActualCorrect && isChosenByStudent) {
                          containerStyle = 'border-success-500 bg-success-50/70 ring-1 ring-success-500';
                          labelStyle = 'bg-success-600 text-white border-success-600';
                          badge = (
                            <span className="text-xs font-bold text-success-700 bg-success-100 px-2.5 py-1 rounded-full flex items-center gap-1 border border-success-300">
                              <CheckCircle className="w-3.5 h-3.5 text-success-600" /> Your Choice (Correct)
                            </span>
                          );
                        } else if (isActualCorrect) {
                          containerStyle = 'border-success-500 bg-success-50/50 ring-1 ring-success-500';
                          labelStyle = 'bg-success-600 text-white border-success-600';
                          badge = (
                            <span className="text-xs font-bold text-success-700 bg-success-100 px-2.5 py-1 rounded-full flex items-center gap-1 border border-success-300">
                              <CheckCircle className="w-3.5 h-3.5 text-success-600" /> Correct Answer
                            </span>
                          );
                        } else if (isChosenByStudent && !isActualCorrect) {
                          containerStyle = 'border-danger-500 bg-danger-50/70 ring-1 ring-danger-500';
                          labelStyle = 'bg-danger-600 text-white border-danger-600';
                          badge = (
                            <span className="text-xs font-bold text-danger-700 bg-danger-100 px-2.5 py-1 rounded-full flex items-center gap-1 border border-danger-300">
                              <XCircle className="w-3.5 h-3.5 text-danger-600" /> Your Choice (Incorrect)
                            </span>
                          );
                        }

                        return (
                          <div key={optIdStr} className={`flex flex-wrap sm:flex-nowrap items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl border transition-all ${containerStyle}`}>
                            <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0 basis-full sm:basis-0">
                              <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs border shrink-0 ${labelStyle}`}>
                                {optionLabel}
                              </div>
                              <div className="text-gray-800 text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: opt.text }} />
                            </div>
                            {badge && <div className="shrink-0 ml-2">{badge}</div>}
                          </div>
                        );
                      } else {
                        // Practice Mode
                        if (isMultipleCorrect) {
                          const practiceSelectedIds = practice.selectedOptionIds || [];
                          const isSelected = practiceSelectedIds.includes(optIdStr);
                          const isActualCorrect = Boolean(opt.isCorrect);

                          if (!practice.isRevealed) {
                            return (
                              <div
                                key={optIdStr}
                                onClick={() => handlePracticeToggleMultiOption(q._id, optIdStr)}
                                className={`flex items-start sm:items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${isSelected ? 'border-primary-500 bg-primary-50/50 shadow-xs' : 'border-gray-200 bg-white hover:border-primary-300'}`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => {}}
                                  className="w-4 h-4 text-primary-600 rounded border-gray-300 pointer-events-none mt-1 sm:mt-0"
                                />
                                <div className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs border border-gray-300 bg-gray-100 text-gray-700 shrink-0">
                                  {optionLabel}
                                </div>
                                <div className="text-gray-800 text-sm leading-relaxed flex-1" dangerouslySetInnerHTML={{ __html: opt.text }} />
                              </div>
                            );
                          } else {
                            let containerStyle = 'border-gray-200 bg-white';
                            let labelStyle = 'bg-gray-100 text-gray-700 border-gray-300';
                            let badge = null;

                            if (isActualCorrect && isSelected) {
                              containerStyle = 'border-success-500 bg-success-50/70 ring-1 ring-success-500';
                              labelStyle = 'bg-success-600 text-white border-success-600';
                              badge = (
                                <span className="text-xs font-bold text-success-700 bg-success-100 px-2.5 py-1 rounded-full flex items-center gap-1 border border-success-300">
                                  <CheckCircle className="w-3.5 h-3.5 text-success-600" /> Your Selection (Correct)
                                </span>
                              );
                            } else if (isActualCorrect) {
                              containerStyle = 'border-success-500 bg-success-50/60 ring-1 ring-success-500';
                              labelStyle = 'bg-success-600 text-white border-success-600';
                              badge = (
                                <span className="text-xs font-bold text-success-700 bg-success-100 px-2.5 py-1 rounded-full flex items-center gap-1 border border-success-300">
                                  <CheckCircle className="w-3.5 h-3.5 text-success-600" /> Correct Answer
                                </span>
                              );
                            } else if (isSelected && !isActualCorrect) {
                              containerStyle = 'border-danger-500 bg-danger-50/70 ring-1 ring-danger-500';
                              labelStyle = 'bg-danger-600 text-white border-danger-600';
                              badge = (
                                <span className="text-xs font-bold text-danger-700 bg-danger-100 px-2.5 py-1 rounded-full flex items-center gap-1 border border-danger-300">
                                  <XCircle className="w-3.5 h-3.5 text-danger-600" /> Your Selection (Incorrect)
                                </span>
                              );
                            }

                            return (
                              <div key={optIdStr} className={`flex flex-wrap sm:flex-nowrap items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl border transition-all ${containerStyle}`}>
                                <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0 basis-full sm:basis-0">
                                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs border shrink-0 ${labelStyle}`}>
                                    {optionLabel}
                                  </div>
                                  <div className="text-gray-800 text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: opt.text }} />
                                </div>
                                {badge && <div className="shrink-0 ml-2">{badge}</div>}
                              </div>
                            );
                          }
                        } else {
                          // Single choice MCQ / TRUE_FALSE
                          if (!practice.isRevealed) {
                            return (
                              <div
                                key={optIdStr}
                                onClick={() => handlePracticeSelectOption(q._id, optIdStr)}
                                className="flex items-start sm:items-center gap-3 p-3.5 rounded-xl border border-gray-200 bg-white hover:border-primary-400 hover:bg-primary-50/40 hover:shadow-sm cursor-pointer transition-all group"
                              >
                                <div className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs border border-gray-300 bg-gray-100 text-gray-700 group-hover:bg-primary-600 group-hover:text-white group-hover:border-primary-600 transition-colors shrink-0">
                                  {optionLabel}
                                </div>
                                <div className="text-gray-800 text-sm leading-relaxed flex-1 group-hover:text-gray-900" dangerouslySetInnerHTML={{ __html: opt.text }} />
                                <span className="text-[11px] font-semibold text-gray-400 group-hover:text-primary-600 opacity-0 group-hover:opacity-100 transition-opacity">
                                  Click to select
                                </span>
                              </div>
                            );
                          } else {
                            const isSelectedInPractice = practice.selectedOptionId === optIdStr;
                            const isActualCorrect = Boolean(opt.isCorrect);

                            let containerStyle = 'border-gray-200 bg-white';
                            let labelStyle = 'bg-gray-100 text-gray-700 border-gray-300';
                            let badge = null;

                            if (isActualCorrect && isSelectedInPractice) {
                              containerStyle = 'border-success-500 bg-success-50/70 ring-1 ring-success-500';
                              labelStyle = 'bg-success-600 text-white border-success-600';
                              badge = (
                                <span className="text-xs font-bold text-success-700 bg-success-100 px-2.5 py-1 rounded-full flex items-center gap-1 border border-success-300">
                                  <CheckCircle className="w-3.5 h-3.5 text-success-600" /> Your Selection (Correct)
                                </span>
                              );
                            } else if (isActualCorrect) {
                              containerStyle = 'border-success-500 bg-success-50/60 ring-1 ring-success-500';
                              labelStyle = 'bg-success-600 text-white border-success-600';
                              badge = (
                                <span className="text-xs font-bold text-success-700 bg-success-100 px-2.5 py-1 rounded-full flex items-center gap-1 border border-success-300">
                                  <CheckCircle className="w-3.5 h-3.5 text-success-600" /> Correct Answer
                                </span>
                              );
                            } else if (isSelectedInPractice && !isActualCorrect) {
                              containerStyle = 'border-danger-500 bg-danger-50/70 ring-1 ring-danger-500';
                              labelStyle = 'bg-danger-600 text-white border-danger-600';
                              badge = (
                                <span className="text-xs font-bold text-danger-700 bg-danger-100 px-2.5 py-1 rounded-full flex items-center gap-1 border border-danger-300">
                                  <XCircle className="w-3.5 h-3.5 text-danger-600" /> Your Selection (Incorrect)
                                </span>
                              );
                            }

                            return (
                              <div key={optIdStr} className={`flex flex-wrap sm:flex-nowrap items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl border transition-all ${containerStyle}`}>
                                <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0 basis-full sm:basis-0">
                                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs border shrink-0 ${labelStyle}`}>
                                    {optionLabel}
                                  </div>
                                  <div className="text-gray-800 text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: opt.text }} />
                                </div>
                                {badge && <div className="shrink-0 ml-2">{badge}</div>}
                              </div>
                            );
                          }
                        }
                      }
                    })}
                  </div>
                )}

                {/* Practice Mode Action Toolbar (Show Solution Button / Reset) */}
                {viewMode === 'practice' && (
                  <div className="mt-4 sm:ml-11 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
                    {!practice.isRevealed ? (
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <HelpCircle className="w-3.5 h-3.5 text-gray-400" />
                          {isMultipleCorrect ? 'Check one or more options above, then click Check Answers' : (isIntegerOrNumerical || !hasOptions) ? 'Type your answer above to check, or' : 'Select an option above to test yourself, or'}
                        </span>
                        <div className="flex items-center gap-2">
                          {isMultipleCorrect && (
                            <Button
                              size="sm"
                              onClick={() => handlePracticeCheckMulti(q._id)}
                              disabled={!practice.selectedOptionIds || practice.selectedOptionIds.length === 0}
                              className="text-xs bg-primary-600 text-white hover:bg-primary-700"
                            >
                              Check Answers
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleToggleRevealPractice(q._id)}
                            className="text-xs text-primary-700 border-primary-200 hover:bg-primary-50"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1" />
                            Show Solution & Answer
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between w-full">
                        <button
                          type="button"
                          onClick={() => handleResetPracticeQuestion(q._id)}
                          className="text-xs font-bold text-gray-600 hover:text-gray-900 flex items-center gap-1 py-1 px-2 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Re-attempt Question
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleRevealPractice(q._id)}
                          className="text-xs font-semibold text-gray-500 hover:text-gray-700 flex items-center gap-1 py-1 px-2 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                          <EyeOff className="w-3.5 h-3.5" /> Hide Solution
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Full Explanation & Solution Card (shown in Full Solutions View or in Practice Mode when revealed) */}
                {q.explanation && (viewMode === 'solutions' || (viewMode === 'practice' && practice.isRevealed)) && (
                  <div className="mt-5 sm:ml-11 p-5 bg-gradient-to-br from-primary-50/70 to-indigo-50/40 rounded-xl border border-primary-100 shadow-inner animate-fade-in">
                    <div className="flex items-center gap-2 text-primary-800 font-bold mb-3 text-sm">
                      <Award className="w-4 h-4 text-primary-600" />
                      Complete Step-by-Step Solution & Explanation
                    </div>
                    <div className="text-gray-700 text-sm leading-relaxed prose max-w-none bg-white/70 p-4 rounded-lg border border-primary-100/50" dangerouslySetInnerHTML={{ __html: q.explanation }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
