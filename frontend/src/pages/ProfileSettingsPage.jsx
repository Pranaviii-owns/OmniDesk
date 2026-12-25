import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Save, Trash2, AlertTriangle } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Modal } from '../components/common/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SUPPORTED_LANGUAGES } from '../config/constants';
import { userService } from '../services';
import { getErrorMessage } from '../services/api';

export default function ProfileSettingsPage() {
  const { profile, firebaseUser, setProfile, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [preferredLanguage, setPreferredLanguage] = useState(profile?.preferredLanguage || 'English');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setPreferredLanguage(profile.preferredLanguage || 'English');
    }
  }, [profile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      const data = await userService.updateMe({
        fullName: fullName.trim(),
        preferredLanguage,
      });
      setProfile(data.user);
      toast.success('Profile preferences updated.');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await userService.deleteMe();
      await logout();
      toast.success('Your account and associated private data have been permanently deleted.');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete account.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell
      title="Profile & Language Settings"
      subtitle="Manage your account details, default language, and privacy controls"
    >
      <div style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div className="card">
          <h2 style={{ fontSize: '1.12rem', fontWeight: 700, marginBottom: 18 }}>
            Account Information
          </h2>

          {error && (
            <div className="alert alert-error mb-4" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="field">
              <label className="field-label" htmlFor="settings-name">
                Full Name
              </label>
              <input
                id="settings-name"
                type="text"
                className="input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="settings-email">
                Email Address
              </label>
              <input
                id="settings-email"
                type="email"
                className="input"
                value={profile?.email || firebaseUser?.email || ''}
                disabled
                style={{ background: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
              />
              <span className="field-hint">Managed via Firebase Authentication.</span>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="settings-lang">
                Preferred Response Language
              </label>
              <select
                id="settings-lang"
                className="select"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
              <span className="field-hint">
                Used as the default language for Personal and Organization chatbot responses.
              </span>
            </div>

            <div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 size={16} className="spin" /> Saving...
                  </>
                ) : (
                  <>
                    <Save size={16} /> Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="card" style={{ borderColor: 'var(--danger-100)' }}>
          <div className="flex items-center gap-2 mb-2" style={{ color: 'var(--danger-700)' }}>
            <AlertTriangle size={18} />
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>Delete Account &amp; Data</h2>
          </div>
          <p className="text-sm text-secondary mb-4">
            Permanently deletes your OmniAI profile, Firebase account, saved custom websites,
            organization workspaces, uploaded files, and associated vector embeddings. This action
            cannot be undone.
          </p>
          <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteOpen(true)}>
            <Trash2 size={15} /> Delete My Account
          </button>
        </div>
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => !deleting && setDeleteOpen(false)}
        title="Confirm Account Deletion"
        subtitle="All saved websites, organizations, files, and embeddings will be erased."
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={deleting}
              onClick={() => setDeleteOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={deleting}
              onClick={handleDeleteAccount}
            >
              {deleting ? (
                <>
                  <Loader2 size={15} className="spin" /> Deleting...
                </>
              ) : (
                'Permanently Delete'
              )}
            </button>
          </>
        }
      >
        <p className="text-sm text-secondary" style={{ lineHeight: 1.65 }}>
          Are you sure you want to permanently delete your account{' '}
          <strong>{profile?.email || firebaseUser?.email}</strong>? This immediately removes your
          personal and organization data from MongoDB, file storage, ChromaDB, and Firebase.
        </p>
      </Modal>
    </AppShell>
  );
}
