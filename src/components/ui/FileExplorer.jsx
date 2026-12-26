import React, { useState, useMemo } from 'react';
import { 
  Folder, 
  FileText, 
  Video, 
  ChevronRight, 
  File as FileIcon, 
  Trash, 
  Download, 
  MoveRight, 
  Eye, 
  EyeOff, 
  Edit2, 
  MoreVertical,
  Layers,
  Lock,
  Unlock,
  CheckCircle2,
  BookOpen,
  ClipboardList
} from 'lucide-react';
import { Button } from '@/components/ui/Button.jsx';
import { cn } from '@/utils/helpers.js';
import { useDeveloperStore } from '@/store';
import { splitTitle } from '@/lib/revision';
import { t } from '@/lib/i18n';

export function FileExplorer({ 
  files = [], 
  onDelete, 
  onEdit, 
  onView, 
  onMove, 
  onToggleActive, 
  onAssignCourses,
  onToggleUnlock,
  selectedBatchId,
  isTeacherView = false,
  isAdminView = false,
  currentPath = '/', 
  onNavigate, 
  onCreateFolder, 
  readOnly = false 
}) {
  const { isDeveloperMode } = useDeveloperStore();

  // Parse files into folder structure based on currentPath
  const { folders, currentFiles } = useMemo(() => {
    const currentFiles = [];
    const currentFolders = [];

    (files || []).forEach(file => {
      let path = file.folderPath || '/';
      if (!path.startsWith('/')) path = '/' + path;
      if (!path.endsWith('/')) path = path + '/';

      if (path === currentPath) {
        if (file.type === 'FOLDER') {
          currentFolders.push(file);
        } else {
          currentFiles.push(file);
        }
      }
    });

    return {
      // Numeric, so "Chapter 2" comes before "Chapter 10".
      folders: currentFolders.sort((a, b) => (a.title || '').localeCompare(b.title || '', undefined, { numeric: true })),
      // On equal titles the chapter's notes come before its test.
      currentFiles: currentFiles.sort((a, b) => (a.title || '').localeCompare(b.title || '', undefined, { numeric: true })
        || Number(a.type === 'TEST') - Number(b.type === 'TEST'))
    };
  }, [files, currentPath]);

  // Only the student's page has tests, so admins and teachers never see tabs.
  const [testsTab, setTestsTab] = useState(false);
  const testCount = currentFiles.filter(f => f.type === 'TEST').length;
  const hasTabs = testCount > 0 && testCount < currentFiles.length;
  const shownFiles = hasTabs ? currentFiles.filter(f => (f.type === 'TEST') === testsTab) : currentFiles;

  const breadcrumbs = currentPath.split('/').filter(Boolean);

  const handleNavigate = (index) => {
    if (index === -1) {
      onNavigate('/');
    } else {
      const newPath = '/' + breadcrumbs.slice(0, index + 1).join('/') + '/';
      onNavigate(newPath);
    }
  };

  const getFileIcon = (type) => {
    switch(type) {
      case 'VIDEO': return <Video className="w-14 h-14 text-red-500 fill-red-100" strokeWidth={1.5} />;
      case 'TEST': return <ClipboardList className="w-14 h-14 text-primary-700" strokeWidth={1.5} />;
      case 'NOTES': return <FileText className="w-14 h-14 text-blue-500 fill-blue-100" strokeWidth={1.5} />;
      default: return <FileIcon className="w-14 h-14 text-gray-500 fill-gray-100" strokeWidth={1.5} />;
    }
  };

  const isItemUnlockedForBatch = (item) => {
    if (!selectedBatchId || selectedBatchId === 'all') return false;
    const batchList = item.unlockedBatches || [];
    return batchList.some(b => (b?._id || b)?.toString() === selectedBatchId?.toString());
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-surface-800 rounded-xl border border-gray-200 dark:border-gray-700">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-surface-900 rounded-t-xl overflow-x-auto">
        <button 
          onClick={() => handleNavigate(-1)}
          className="text-gray-600 dark:text-gray-300 hover:text-primary-600 font-medium"
        >
          Root
        </button>
        {breadcrumbs.map((crumb, idx) => (
          <React.Fragment key={idx}>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <button 
              onClick={() => handleNavigate(idx)}
              className={cn(
                "hover:text-primary-600 font-medium whitespace-nowrap",
                idx === breadcrumbs.length - 1 ? "text-primary-600" : "text-gray-600 dark:text-gray-300"
              )}
            >
              {crumb}
            </button>
          </React.Fragment>
        ))}
      </div>

      {/* Content Grid */}
      {/* A new key per folder, so each one opens at its top. */}
      <div key={currentPath} className="p-4 flex-1 overflow-y-auto">
        {folders.length === 0 && currentFiles.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-500">
            <Folder className="w-16 h-16 text-gray-300 mb-4" />
            <p className="text-lg font-medium">This folder is empty</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {folders.map(folder => {
              const isUnlocked = isItemUnlockedForBatch(folder);
              const assignedCourses = folder.courseIds || [];

              return (
                <div 
                  key={folder._id}
                  className="group relative flex flex-col bg-white dark:bg-surface-800 rounded-2xl border border-gray-100 hover:border-yellow-200 hover:shadow-lg hover:-translate-y-1 transition-all overflow-hidden cursor-pointer"
                  onClick={() => onNavigate(currentPath + folder.title + '/')}
                >
                  {/* Status Overlay Badges */}
                  <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1.5 pointer-events-none">
                    {isTeacherView && selectedBatchId && selectedBatchId !== 'all' && (
                      <span className={cn(
                        "px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-sm backdrop-blur-md",
                        isUnlocked
                          ? "bg-emerald-500/90 text-white"
                          : "bg-amber-500/90 text-white"
                      )}>
                        {isUnlocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        {isUnlocked ? "Unlocked for Batch" : "Locked for Batch"}
                      </span>
                    )}
                  </div>

                  {!readOnly && (
                    <div className="absolute top-0 left-0 right-0 p-2.5 bg-gradient-to-b from-black/60 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-all flex flex-wrap justify-end gap-1.5 z-20">
                      {isTeacherView && selectedBatchId && selectedBatchId !== 'all' && onToggleUnlock && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); onToggleUnlock(folder, !isUnlocked); }}
                          className={cn(
                            "flex items-center gap-1 px-3 py-1.5 rounded-lg shadow-md text-xs font-black transition-all backdrop-blur-md",
                            isUnlocked 
                              ? "bg-amber-100 text-amber-900 hover:bg-amber-200 border border-amber-300" 
                              : "bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-600/30"
                          )}
                          title={isUnlocked ? "Lock this folder for this batch" : "Unlock this folder for this batch"}
                        >
                          {isUnlocked ? <Lock className="w-3.5 h-3.5 text-amber-700" /> : <Unlock className="w-3.5 h-3.5" />}
                          {isUnlocked ? "Lock for Batch" : "Unlock for Batch"}
                        </button>
                      )}

                      {!isTeacherView && onAssignCourses && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); onAssignCourses(folder); }}
                          className="flex items-center gap-1 px-2 py-1 bg-white/95 hover:bg-amber-50 text-gray-700 hover:text-amber-600 rounded-md shadow-sm text-[11px] font-bold transition-colors backdrop-blur-sm"
                          title="Assign to Courses"
                        >
                          <Layers className="w-3 h-3 text-amber-500" /> Assign Courses
                        </button>
                      )}

                      {!isTeacherView && onEdit && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); onEdit(folder); }}
                          className="flex items-center gap-1 px-2 py-1 bg-white/95 hover:bg-blue-50 text-gray-700 hover:text-blue-600 rounded-md shadow-sm text-[11px] font-bold transition-colors backdrop-blur-sm"
                        >
                          <Edit2 className="w-3 h-3" /> Edit
                        </button>
                      )}

                      {!isTeacherView && onMove && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); onMove(folder); }}
                          className="flex items-center gap-1 px-2 py-1 bg-white/95 hover:bg-indigo-50 text-gray-700 hover:text-indigo-600 rounded-md shadow-sm text-[11px] font-bold transition-colors backdrop-blur-sm"
                        >
                          <MoveRight className="w-3 h-3" /> Move
                        </button>
                      )}

                      {!isTeacherView && onToggleActive && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); onToggleActive(folder); }}
                          className={cn(
                            "flex items-center gap-1 px-2 py-1 bg-white/95 rounded-md shadow-sm text-[11px] font-bold transition-colors backdrop-blur-sm",
                            folder.isActive !== false 
                              ? "hover:bg-yellow-50 text-gray-700 hover:text-yellow-600" 
                              : "hover:bg-green-50 text-gray-700 hover:text-green-600"
                          )}
                        >
                          {folder.isActive !== false ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          {folder.isActive !== false ? "Unpublish" : "Publish"}
                        </button>
                      )}

                      {!isTeacherView && onDelete && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); onDelete(folder._id); }}
                          className="flex items-center gap-1 px-2 py-1 bg-white/95 hover:bg-red-50 text-gray-700 hover:text-red-600 rounded-md shadow-sm text-[11px] font-bold transition-colors backdrop-blur-sm"
                        >
                          <Trash className="w-3 h-3" /> Delete
                        </button>
                      )}
                    </div>
                  )}

                  <div className="h-32 bg-gradient-to-br from-blue-50/80 to-indigo-50/80 dark:from-surface-700 dark:to-surface-800 flex items-center justify-center relative overflow-hidden group-hover:from-blue-100/80 group-hover:to-indigo-100/80 transition-colors">
                    <div className="p-3.5 bg-white/70 dark:bg-black/20 rounded-2xl backdrop-blur-md shadow-sm group-hover:scale-110 transition-transform duration-300 group-hover:shadow-md">
                      <Folder className="w-10 h-10 text-indigo-500 fill-indigo-100/50" strokeWidth={1.5} />
                    </div>
                  </div>
                  
                  <div className="p-3.5 bg-white dark:bg-surface-800 flex flex-col items-center justify-center gap-1">
                    <span className="text-[15px] font-medium text-gray-800 dark:text-gray-100 line-clamp-2 w-full text-center" title={folder.title}>
                      {folder.title}
                    </span>
                    
                    {/* Course Assignments Badges */}
                    {assignedCourses.length > 0 && (
                      <div className="flex flex-wrap items-center justify-center gap-1 mt-0.5">
                        {assignedCourses.slice(0, 2).map((c, i) => (
                          <span key={i} className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full font-bold">
                            {c.name || c}
                          </span>
                        ))}
                        {assignedCourses.length > 2 && (
                          <span className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full font-bold">
                            +{assignedCourses.length - 2}
                          </span>
                        )}
                      </div>
                    )}

                    {!readOnly && !isTeacherView && !folder.batchId && (!folder.batchIds || folder.batchIds.length === 0) && assignedCourses.length === 0 && (
                      <span className="text-[10px] text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full font-semibold mt-0.5">
                        Material Bank
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {hasTabs && (
              <div role="group" aria-label={t('student.study.available')} className="col-span-full flex gap-1 p-1 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-surface-900">
                {[false, true].map(isTests => (
                  <button
                    key={String(isTests)}
                    type="button"
                    aria-pressed={testsTab === isTests}
                    onClick={() => setTestsTab(isTests)}
                    className={cn(
                      "flex-1 min-h-[44px] px-3 rounded-xl text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700",
                      testsTab === isTests ? "bg-primary-700 text-white" : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-surface-700"
                    )}
                  >
                    {t(isTests ? 'student.study.testsTab' : 'student.study.notesTab', { count: isTests ? testCount : currentFiles.length - testCount })}
                  </button>
                ))}
              </div>
            )}

            {shownFiles.map(file => {
              const isUnlocked = isItemUnlockedForBatch(file);
              const assignedCourses = file.courseIds || [];
              // Students see the chapter name first: the long subject part
              // would push it out of the card.
              const chapter = readOnly && file.revisionOrder != null ? splitTitle(file.title || '') : null;

              return (
                <div 
                  key={file._id}
                  className="group relative flex flex-col bg-white dark:bg-surface-800 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all overflow-hidden cursor-pointer"
                  onClick={() => onView(file)}
                >
                  {/* Status Overlay Badges */}
                  <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1.5 pointer-events-none">
                    {isTeacherView && selectedBatchId && selectedBatchId !== 'all' && (
                      <span className={cn(
                        "px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-sm backdrop-blur-md",
                        isUnlocked
                          ? "bg-emerald-500/90 text-white"
                          : "bg-amber-500/90 text-white"
                      )}>
                        {isUnlocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        {isUnlocked ? "Unlocked for Batch" : "Locked for Batch"}
                      </span>
                    )}
                  </div>

                  {/* Actions overlay */}
                  {!readOnly && (
                    <div className="absolute top-0 left-0 right-0 p-2.5 bg-gradient-to-b from-black/60 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-all flex flex-wrap justify-end gap-1.5 z-20">
                      {isTeacherView && selectedBatchId && selectedBatchId !== 'all' && onToggleUnlock && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); onToggleUnlock(file, !isUnlocked); }}
                          className={cn(
                            "flex items-center gap-1 px-3 py-1.5 rounded-lg shadow-md text-xs font-black transition-all backdrop-blur-md",
                            isUnlocked 
                              ? "bg-amber-100 text-amber-900 hover:bg-amber-200 border border-amber-300" 
                              : "bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-600/30"
                          )}
                          title={isUnlocked ? "Lock this file for this batch" : "Unlock this file for this batch"}
                        >
                          {isUnlocked ? <Lock className="w-3.5 h-3.5 text-amber-700" /> : <Unlock className="w-3.5 h-3.5" />}
                          {isUnlocked ? "Lock for Batch" : "Unlock for Batch"}
                        </button>
                      )}

                      {!isTeacherView && onAssignCourses && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); onAssignCourses(file); }}
                          className="flex items-center gap-1 px-2 py-1 bg-white/95 hover:bg-amber-50 text-gray-700 hover:text-amber-600 rounded-md shadow-sm text-[11px] font-bold transition-colors backdrop-blur-sm"
                          title="Assign to Courses"
                        >
                          <Layers className="w-3 h-3 text-amber-500" /> Assign Courses
                        </button>
                      )}

                      {!isTeacherView && onEdit && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); onEdit(file); }}
                          className="flex items-center gap-1 px-2 py-1 bg-white/95 hover:bg-blue-50 text-gray-700 hover:text-blue-600 rounded-md shadow-sm text-[11px] font-bold transition-colors backdrop-blur-sm"
                        >
                          <Edit2 className="w-3 h-3" /> Edit
                        </button>
                      )}

                      {!isTeacherView && onMove && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); onMove(file); }}
                          className="flex items-center gap-1 px-2 py-1 bg-white/95 hover:bg-indigo-50 text-gray-700 hover:text-indigo-600 rounded-md shadow-sm text-[11px] font-bold transition-colors backdrop-blur-sm"
                        >
                          <MoveRight className="w-3 h-3" /> Move
                        </button>
                      )}

                      {!isTeacherView && onToggleActive && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); onToggleActive(file); }}
                          className={cn(
                            "flex items-center gap-1 px-2 py-1 bg-white/95 rounded-md shadow-sm text-[11px] font-bold transition-colors backdrop-blur-sm",
                            file.isActive !== false 
                              ? "hover:bg-yellow-50 text-gray-700 hover:text-yellow-600" 
                              : "hover:bg-green-50 text-gray-700 hover:text-green-600"
                          )}
                        >
                          {file.isActive !== false ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          {file.isActive !== false ? "Unpublish" : "Publish"}
                        </button>
                      )}

                      {!isTeacherView && onDelete && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); onDelete(file._id); }}
                          className="flex items-center gap-1 px-2 py-1 bg-white/95 hover:bg-red-50 text-gray-700 hover:text-red-600 rounded-md shadow-sm text-[11px] font-bold transition-colors backdrop-blur-sm"
                        >
                          <Trash className="w-3 h-3" /> Delete
                        </button>
                      )}
                    </div>
                  )}

                  {/* Top Half: White Preview Area */}
                  <div className="h-32 bg-white flex items-center justify-center p-4 relative overflow-hidden">
                     <div className="absolute inset-0 p-5 opacity-[0.03] flex flex-col gap-3">
                       <div className="h-2 w-3/4 bg-black rounded"></div>
                       <div className="h-2 w-full bg-black rounded"></div>
                       <div className="h-2 w-5/6 bg-black rounded"></div>
                       <div className="h-2 w-full bg-black rounded mt-2"></div>
                       <div className="h-2 w-4/5 bg-black rounded"></div>
                     </div>
                     <div className="transform group-hover:scale-110 transition-transform duration-300 z-10 opacity-80 group-hover:opacity-100">
                       {getFileIcon(file.type)}
                     </div>
                  </div>
                  
                  {/* Bottom Half: Colored Footer */}
                  <div className={cn(
                    "p-3 flex flex-col gap-1 relative z-20", 
                    file.isActive === false ? "bg-gray-600" : (isTeacherView && isUnlocked ? "bg-emerald-800" : "bg-primary-700")
                  )}>
                     <div className="flex items-center gap-3">
                        <div className="bg-white p-1.5 rounded shrink-0 shadow-sm flex items-center justify-center">
                           {file.type === 'VIDEO' ? <Video className="w-5 h-5 text-red-500 fill-red-100" /> : file.type === 'TEST' ? <ClipboardList className="w-5 h-5 text-primary-700" /> : <FileText className="w-5 h-5 text-red-500 fill-red-100" />}
                        </div>
                        <span className="text-[15px] font-medium text-white line-clamp-2 w-full" title={file.title}>
                          {chapter ? chapter.name : file.title} {file.isActive === false && "(Unpublished)"}
                        </span>
                     </div>
                     <div className="flex items-center justify-between mt-1.5 pl-11">
                       <span className="text-[11px] text-primary-100/80 line-clamp-1 font-medium">
                         {chapter?.series || file.kindLabel || file.type} • {
                           file.note ? (chapter?.series ? `${file.kindLabel} • ${file.note}` : file.note) : chapter ? file.type : assignedCourses.length > 0 
                             ? `${assignedCourses.length} Course${assignedCourses.length > 1 ? 's' : ''}` 
                             : ((file.batchId?.name || file.subjectId?.name) ? (file.batchId?.name || 'Global') : 'Material Bank')
                         }
                       </span>
                     </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
