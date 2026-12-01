import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, BookOpenCheck, CheckCircle2, IdCard, RefreshCw, Search } from 'lucide-react';
import { quizApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { authApi } from '../../api/index.js';
import PageHeader from '../../components/PageHeader.jsx';
import QuizCard from '../../components/QuizCard.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Input, Select } from '../../components/ui/Input.jsx';
import { SectionLoader } from '../../components/ui/Spinner.jsx';
import { Card, CardBody } from '../../components/ui/Card.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { cn } from '../../utils/format.js';

const filters = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Live now' },
  { value: 'upcoming', label: 'Upcoming' }
];

export default function StudentQuizzes() {
  const toast = useToast();
  const { user, refreshUser } = useAuth();
  const [profileForm, setProfileForm] = useState({
    university: user?.university || '',
    department: user?.department || '',
    semester: user?.semester || '',
    section: user?.section || '',
    subjectName: user?.subjectName || '',
    teacherName: user?.teacherName || ''
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [quizzes, setQuizzes] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [loading, setLoading] = useState(true);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [searchSemester, setSearchSemester] = useState('');
  const [searchSection, setSearchSection] = useState('');
  const [searchSubjectName, setSearchSubjectName] = useState('');
  const [searchTeacherName, setSearchTeacherName] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(null);
  const [verifyRollNumber, setVerifyRollNumber] = useState('');
  const [verifyingQuizId, setVerifyingQuizId] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const loadSubjects = useCallback(async () => {
    setSubjectsLoading(true);
    try {
      const response = await quizApi.subjects();
      const list = response.data.data.subjects || [];
      setSubjects(list);
      setSelectedSubject((current) => current || (list.length ? list[0].subjectCode || list[0].subjectName : ''));
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load subjects.');
      toast.error(message);
    } finally {
      setSubjectsLoading(false);
    }
  }, [toast]);

  const load = useCallback(async () => {
    if (!selectedSubject) {
      setQuizzes([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await quizApi.list({ limit: 100, subject: selectedSubject });
      setQuizzes(response.data.data.quizzes || []);
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load quizzes.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [toast, selectedSubject]);

  const openVerify = (quizId) => {
    setVerifyingQuizId(quizId);
    setVerifyRollNumber('');
    setVerifyOpen(true);
  };

  const handleVerifyRollNumber = async () => {
    if (!verifyingQuizId || !verifyRollNumber.trim()) return;
    setVerifying(true);
    setError('');
    try {
      const response = await quizApi.verifyStudentRollNumber(verifyingQuizId, verifyRollNumber.trim());
      if (response.data.data.verified) {
        toast.success(response.data.message, { title: 'Verified' });
        setVerifyOpen(false);
        setVerifyingQuizId(null);
        setVerifyRollNumber('');
        await load();
      } else {
        setError(response.data.message || 'Roll number verification failed.');
        toast.error(response.data.message || 'Access denied.', { title: 'Verification failed' });
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to verify roll number.'));
      toast.error(getErrorMessage(requestError, 'Unable to verify roll number.'));
    } finally {
      setVerifying(false);
    }
  };

  const onSearchQuizzes = async () => {
    setSearchLoading(true);
    setError('');
    try {
      const response = await quizApi.searchAcademic({
        semester: searchSemester.trim() || undefined,
        section: searchSection.trim() || undefined,
        subjectName: searchSubjectName.trim() || undefined,
        teacherName: searchTeacherName.trim() || undefined,
        rollNumber: user?.rollNumber || ''
      });
      setQuizzes(response.data.data.quizzes || []);
      setSelectedSubject('');
      setSearchSemester('');
      setSearchSection('');
      setSearchSubjectName('');
      setSearchTeacherName('');
      toast.success(response.data.message || 'Quizzes found.', { title: 'Search results' });
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to search quizzes.');
      setError(message);
      toast.error(message, { title: 'Search failed' });
    } finally {
      setSearchLoading(false);
    }
  };

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setProfileForm({
      university: user?.university || '',
      department: user?.department || '',
      semester: user?.semester || '',
      section: user?.section || '',
      subjectName: user?.subjectName || '',
      teacherName: user?.teacherName || ''
    });
  }, [user]);

  const needsProfile = Boolean(user) && (!user.university || !user.department || !user.semester || !user.section || !user.subjectName || !user.teacherName);

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      await authApi.updateProfile({
        university: profileForm.university.trim() || undefined,
        department: profileForm.department.trim() || undefined,
        semester: profileForm.semester.trim() || undefined,
        section: profileForm.section.trim() || undefined,
        subjectName: profileForm.subjectName.trim() || undefined,
        teacherName: profileForm.teacherName.trim() || undefined
      });
      await refreshUser();
      toast.success('Academic details saved.', { title: 'Profile updated' });
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to save academic details.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const counts = useMemo(
    () => ({
      all: quizzes.length,
      active: quizzes.filter((quiz) => quiz.availability === 'active').length,
      upcoming: quizzes.filter((quiz) => quiz.availability === 'upcoming').length,
      ended: quizzes.filter((quiz) => quiz.availability === 'ended').length
    }),
    [quizzes]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return quizzes.filter((quiz) => {
      const matchesStatus = status === 'all' || quiz.availability === status;
      const matchesSearch =
        !term ||
        quiz.title.toLowerCase().includes(term) ||
        quiz.subject.toLowerCase().includes(term) ||
        quiz.description?.toLowerCase().includes(term);
      // Show quizzes that need roll number verification too
      const needsVerification =
        quiz.studentListExtractionStatus === 'confirmed' && quiz.isAuthorized !== true;
      const isAuthorized = !needsVerification;
      return matchesStatus && matchesSearch && (isAuthorized || needsVerification);
    });
  }, [quizzes, search, status]);

  if (needsProfile) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Academic details" title="Complete your academic information" subtitle="We use these details to show quizzes for your class." />
        <Card className="max-w-2xl">
          <CardBody>
            <form onSubmit={handleSaveProfile} className="grid gap-4 sm:grid-cols-2">
              <Input label="University" value={profileForm.university} onChange={(event) => setProfileForm((current) => ({ ...current, university: event.target.value }))} required />
              <Input label="Department" value={profileForm.department} onChange={(event) => setProfileForm((current) => ({ ...current, department: event.target.value }))} required />
              <Input label="Semester" value={profileForm.semester} onChange={(event) => setProfileForm((current) => ({ ...current, semester: event.target.value }))} required />
              <Input label="Section" value={profileForm.section} onChange={(event) => setProfileForm((current) => ({ ...current, section: event.target.value }))} required />
              <Input label="Subject name" value={profileForm.subjectName} onChange={(event) => setProfileForm((current) => ({ ...current, subjectName: event.target.value }))} required />
              <Input label="Teacher name" value={profileForm.teacherName} onChange={(event) => setProfileForm((current) => ({ ...current, teacherName: event.target.value }))} required />
              <div className="sm:col-span-2 flex justify-end">
                <Button type="submit" loading={savingProfile}>Save details</Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (loading) return <SectionLoader label="Loading assessments…" />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Assessments"
        title="Available quizzes"
        subtitle="Browse live, upcoming, and completed assessments. Your attempt limits and results are shown on each card."
        actions={
          <Button variant="outline" size="sm" icon={RefreshCw} onClick={load}>
            Refresh
          </Button>
        }
      />

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { label: 'University', value: user?.university },
            { label: 'Department', value: user?.department },
            { label: 'Class', value: user?.class },
            { label: 'Section', value: user?.section },
            { label: 'Semester', value: user?.semester },
            { label: 'Subject', value: user?.subjectName }
          ].map((item) => (
            <div key={item.label}>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">{item.label}</p>
              <p className="mt-0.5 text-sm font-medium text-ink-800">{item.value || '—'}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xs">
            <Select
              label="Subject"
              value={selectedSubject}
              onChange={(event) => setSelectedSubject(event.target.value)}
              disabled={subjectsLoading || subjects.length === 0}
            >
              {subjects.length === 0 ? <option value="">No subjects available</option> : null}
              {subjects.map((subject, index) => (
                <option key={`${subject.subjectName}-${subject.subjectCode || index}`} value={subject.subjectCode || subject.subjectName}>
                  {subject.subjectName}
                  {subject.subjectCode ? ` (${subject.subjectCode})` : ''}
                </option>
              ))}
            </Select>
          </div>
          <p className="text-xs text-ink-400 sm:pb-2">
            {subjectsLoading ? 'Loading subjects...' : `${subjects.length} subject${subjects.length === 1 ? '' : 's'} available`}
          </p>
        </div>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {filters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setStatus(filter.value)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition',
                  status === filter.value
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-ink-500 hover:bg-ink-100 hover:text-ink-800'
                )}
              >
                {filter.label}
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px]',
                    status === filter.value ? 'bg-white/20 text-white' : 'bg-ink-100 text-ink-500'
                  )}
                >
                  {counts[filter.value]}
                </span>
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,280px)_160px]">
            <Input
              icon={Search}
              placeholder="Search title or subject…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search quizzes"
            />
            <Select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status">
              {filters.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card margin-top-4">
        <h3 className="text-sm font-semibold text-ink-700 mb-3">Search Quizzes</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSearch('');
            setStatus('all');
            onSearchQuizzes();
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Semester"
              value={searchSemester}
              onChange={(event) => setSearchSemester(event.target.value)}
              required
            />
            <Input
              label="Section"
              value={searchSection}
              onChange={(event) => setSearchSection(event.target.value)}
              required
            />
            <Input
              label="Subject Name"
              value={searchSubjectName}
              onChange={(event) => setSearchSubjectName(event.target.value)}
              required
            />
            <Input
              label="Teacher Name"
              value={searchTeacherName}
              onChange={(event) => setSearchTeacherName(event.target.value)}
              required
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" loading={searchLoading}>
              {searchLoading ? 'Searching...' : 'Search Quizzes'}
            </Button>
          </div>
        </form>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-ink-200/80 bg-white shadow-card">
          <EmptyState
            icon={BookOpenCheck}
            title="No quizzes match your filters"
            description="Try a different status or search term. New assessments appear here as soon as they are published."
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setStatus('all');
                }}
              >
                Clear filters
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((quiz) => {
            const needsVerification =
              quiz.studentListExtractionStatus === 'confirmed' && quiz.isAuthorized !== true;
            return (
              <QuizCard
                key={quiz.id}
                quiz={quiz}
                needsVerification={needsVerification}
                onVerify={() => openVerify(quiz.id)}
              />
            );
          })}
        </div>
      )}

      <Modal
        open={verifyOpen}
        onClose={() => setVerifyOpen(false)}
        title="Verify Roll Number"
        description="Enter your roll number to verify access to this quiz."
        icon={IdCard}
        footer={
          <>
            <Button variant="outline" onClick={() => setVerifyOpen(false)} disabled={verifying}>
              Cancel
            </Button>
            <Button variant="secondary" loading={verifying} onClick={handleVerifyRollNumber} disabled={verifying || !verifyRollNumber.trim()}>
              Verify
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Roll number"
            value={verifyRollNumber}
            onChange={(event) => setVerifyRollNumber(event.target.value)}
            placeholder="e.g. CS21001"
            required
          />
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}
          <p className="text-xs text-ink-500">
            Your roll number must match the authorized list uploaded by your teacher for this quiz.
          </p>
        </div>
      </Modal>
    </div>
  );
}
