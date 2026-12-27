import { Bell, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { authApi, projectsApi } from "../services/api.js";

export default function SettingsPage() {
  const { user } = useOutletContext();
  const navigate = useNavigate();
  const [reminderDays, setReminderDays] = useState([1, 0]);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [settingsError, setSettingsError] = useState("");

  useEffect(() => {
    let active = true;
    projectsApi.reminderPreferences().then(({ daysBefore }) => {
      if (active) setReminderDays(daysBefore);
    }).catch((error) => {
      if (active) setSettingsError(error.message);
    });
    return () => { active = false; };
  }, []);

  async function signOut() {
    await authApi.logout();
    navigate("/");
  }

  async function saveSettings(event) {
    event.preventDefault();
    setSettingsError("");
    setSaving(true);
    try {
      const { daysBefore } = await projectsApi.saveReminderPreferences(reminderDays);
      setReminderDays(daysBefore);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1800);
    } catch (error) {
      setSettingsError(error.message);
    } finally {
      setSaving(false);
    }
  }

  function toggleReminder(day, enabled) {
    setReminderDays((current) => enabled
      ? [...new Set([...current, day])].sort((left, right) => right - left)
      : current.filter((value) => value !== day));
  }

  return <div className="settings-page"><div className="settings-heading"><p className="eyebrow">Workspace settings</p><h1>Make ProjectHub work your way.</h1><p>Manage your profile and workspace preferences.</p></div><form className="settings-form" onSubmit={saveSettings}><section className="settings-section"><div className="settings-section-heading"><UserRound size={19} /><div><h2>Profile</h2><p>Your account details</p></div></div><div className="settings-fields"><label><span>Display name</span><input name="displayName" defaultValue={user?.profile?.displayName || ""} required /></label><label><span>Email</span><input value={user?.email || ""} readOnly /></label><label><span>Role</span><input value={user?.role || ""} readOnly /></label></div></section><section className="settings-section"><div className="settings-section-heading"><Bell size={19} /><div><h2>Deadline reminders</h2><p>Email reminders go to your account address: {user?.email || "loading"}</p></div></div><fieldset className="reminder-options" disabled={saving}><legend>Send an email reminder</legend><label><input type="checkbox" checked={reminderDays.includes(1)} onChange={(event) => toggleReminder(1, event.target.checked)} /><span>One day before the deadline</span></label><label><input type="checkbox" checked={reminderDays.includes(0)} onChange={(event) => toggleReminder(0, event.target.checked)} /><span>On the deadline</span></label></fieldset></section><section className="settings-section"><div className="settings-section-heading"><ShieldCheck size={19} /><div><h2>Account access</h2><p>Your role controls available workspace actions.</p></div></div><p className="settings-access-note">You are signed in as <strong>{user?.role || "USER"}</strong>. Faculty review tools are available only to faculty accounts.</p><button className="settings-signout" type="button" onClick={signOut}><LogOut size={16} /> Sign out</button></section><div className="settings-actions"><span>{settingsError || (saved ? "Reminder settings saved" : "")}</span><button className="button" type="submit" disabled={saving}>{saving ? "Saving..." : "Save reminder settings"}</button></div></form></div>;
}
