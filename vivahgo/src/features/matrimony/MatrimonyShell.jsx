import { useEffect, useMemo, useState } from "react";
import "../../styles.css";
import "./matrimony.css";
import FeedbackModal from "../../components/FeedbackModal.jsx";
import LegalFooter from "../../components/LegalFooter.jsx";
import NavIcon from "../../components/NavIcon.jsx";
import { createInitialMatrimonyState, DEFAULT_DISCOVERY_FILTERS, MATRIMONY_PROFILES } from "./mockData.js";

const STORAGE_KEY = "vivahgo.matrimony.workspace.v1";
const APP_VIEWS = [
  { id: "discover", label: "Discover", helper: "Search and filter profiles", icon: "discover" },
  { id: "matches", label: "Matches", helper: "Shortlists and smart suggestions", icon: "matches" },
  { id: "chat", label: "Chat", helper: "Private, respectful conversations", icon: "chat" },
  { id: "profile", label: "Profile", helper: "Manage your profile and preferences", icon: "profile" },
];

function normalizeText(value = "") {
  return String(value || "").trim().toLowerCase();
}

function dedupeList(values = []) {
  return Array.from(new Set(values.filter(Boolean)));
}

function safeLoadWorkspace() {
  if (typeof window === "undefined") {
    return createInitialMatrimonyState();
  }

  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);
    if (!rawValue) {
      return createInitialMatrimonyState();
    }

    const parsed = JSON.parse(rawValue);
    const initialState = createInitialMatrimonyState();

    return {
      ...initialState,
      ...parsed,
      discoveryFilters: {
        ...DEFAULT_DISCOVERY_FILTERS,
        ...(parsed.discoveryFilters || {}),
      },
      currentUser: {
        ...initialState.currentUser,
        ...(parsed.currentUser || {}),
        agePreference: {
          ...initialState.currentUser.agePreference,
          ...(parsed.currentUser?.agePreference || {}),
        },
      },
      shortlistIds: Array.isArray(parsed.shortlistIds) ? parsed.shortlistIds : initialState.shortlistIds,
      sentInterestIds: Array.isArray(parsed.sentInterestIds) ? parsed.sentInterestIds : initialState.sentInterestIds,
      chatThreads: Array.isArray(parsed.chatThreads) ? parsed.chatThreads : initialState.chatThreads,
    };
  } catch (error) {
    console.error("Could not restore matrimony workspace:", error);
    return createInitialMatrimonyState();
  }
}

function calculateCompatibility(currentUser, profile) {
  let score = 50;
  const reasons = [];
  const sharedInterests = (profile.interests || []).filter((interest) => currentUser.interests?.includes(interest));

  const preferredCities = (currentUser.preferredCities || []).map(normalizeText);
  if (preferredCities.includes(normalizeText(profile.city))) {
    score += 14;
    reasons.push(`${profile.city} is in your preferred city list`);
  }

  const preferredCommunities = (currentUser.preferredCommunities || []).map(normalizeText);
  if (preferredCommunities.includes("any") || preferredCommunities.includes(normalizeText(profile.community))) {
    score += 10;
    reasons.push(`${profile.community} aligns with your community preference`);
  }

  const preferredProfessions = (currentUser.preferredProfessions || []).map(normalizeText);
  if (preferredProfessions.includes(normalizeText(profile.profession))) {
    score += 12;
    reasons.push(`${profile.profession} matches the professional background you prefer`);
  }

  const minAge = Number(currentUser.agePreference?.min || 0);
  const maxAge = Number(currentUser.agePreference?.max || 99);
  if (profile.age >= minAge && profile.age <= maxAge) {
    score += 8;
    reasons.push(`Age ${profile.age} falls within your preferred range`);
  }

  if (sharedInterests.length > 0) {
    score += Math.min(sharedInterests.length * 4, 12);
    reasons.push(`${sharedInterests.length} shared interest${sharedInterests.length > 1 ? "s" : ""}: ${sharedInterests.join(", ")}`);
  }

  if (profile.verified) {
    score += 6;
    reasons.push("Verified profile with active presence");
  }

  return {
    score: Math.min(score, 98),
    reasons,
  };
}

function buildThreadForProfile(profile) {
  return {
    id: `thread-${profile.id}`,
    profileId: profile.id,
    unreadCount: 0,
    messages: [
      {
        id: `thread-${profile.id}-welcome`,
        sender: "them",
        text: `Hi, thanks for connecting. I’d be happy to get to know you better and see whether our families and values align.`,
        sentAt: "Just now",
      },
    ],
  };
}

function computeProfileCompletion(user) {
  const checkpoints = [
    user.fullName,
    user.city,
    user.community,
    user.profession,
    user.education,
    user.bio,
    user.expectations,
    user.languages?.length,
    user.interests?.length,
    user.preferredCities?.length,
    user.preferredProfessions?.length,
  ];
  const completed = checkpoints.filter(Boolean).length;
  return Math.round((completed / checkpoints.length) * 100);
}

function formatListInput(values = []) {
  return (Array.isArray(values) ? values : []).join(", ");
}

function parseCommaSeparatedList(value = "") {
  return dedupeList(
    String(value || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
  );
}

export default function MatrimonyShell() {
  const [workspace, setWorkspace] = useState(safeLoadWorkspace);
  const [draftMessage, setDraftMessage] = useState("");
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
  }, [workspace]);

  const currentUser = workspace.currentUser;
  const profileCompletion = computeProfileCompletion(currentUser);
  const profilesById = useMemo(
    () => Object.fromEntries(MATRIMONY_PROFILES.map((profile) => [profile.id, profile])),
    []
  );

  const profileOptions = useMemo(() => {
    return {
      cities: dedupeList(MATRIMONY_PROFILES.map((profile) => profile.city)).sort(),
      communities: dedupeList(MATRIMONY_PROFILES.map((profile) => profile.community)).sort(),
      professions: dedupeList(MATRIMONY_PROFILES.map((profile) => profile.profession)).sort(),
    };
  }, []);

  const scoredProfiles = useMemo(() => {
    return MATRIMONY_PROFILES.map((profile) => ({
      ...profile,
      compatibility: calculateCompatibility(currentUser, profile),
      isShortlisted: workspace.shortlistIds.includes(profile.id),
      hasSentInterest: workspace.sentInterestIds.includes(profile.id),
    })).sort((left, right) => right.compatibility.score - left.compatibility.score);
  }, [currentUser, workspace.sentInterestIds, workspace.shortlistIds]);

  const filteredProfiles = useMemo(() => {
    const filters = workspace.discoveryFilters;
    return scoredProfiles.filter((profile) => {
      const query = normalizeText(filters.query);
      const matchesQuery = !query
        || normalizeText(profile.fullName).includes(query)
        || normalizeText(profile.profession).includes(query)
        || normalizeText(profile.city).includes(query)
        || normalizeText(profile.community).includes(query);

      const matchesCity = filters.city === "Any" || profile.city === filters.city;
      const matchesCommunity = filters.community === "Any" || profile.community === filters.community;
      const matchesProfession = filters.profession === "Any" || profile.profession === filters.profession;
      const matchesIntent = filters.intent === "Any" || profile.intent === filters.intent;
      const matchesAge = profile.age >= Number(filters.ageMin || 0) && profile.age <= Number(filters.ageMax || 99);
      const matchesVerified = !filters.verifiedOnly || profile.verified;

      return matchesQuery && matchesCity && matchesCommunity && matchesProfession && matchesIntent && matchesAge && matchesVerified;
    });
  }, [scoredProfiles, workspace.discoveryFilters]);

  const recommendedProfiles = useMemo(() => {
    return scoredProfiles.filter((profile) => !workspace.shortlistIds.includes(profile.id)).slice(0, 3);
  }, [scoredProfiles, workspace.shortlistIds]);

  const shortlistProfiles = useMemo(() => {
    return scoredProfiles.filter((profile) => workspace.shortlistIds.includes(profile.id));
  }, [scoredProfiles, workspace.shortlistIds]);

  const selectedProfile = profilesById[workspace.activeProfileId] || filteredProfiles[0] || scoredProfiles[0] || null;
  const chatThreads = useMemo(() => {
    return workspace.chatThreads
      .map((thread) => {
        const profile = profilesById[thread.profileId];
        const lastMessage = thread.messages[thread.messages.length - 1];
        return {
          ...thread,
          profile,
          lastMessage,
        };
      })
      .filter((thread) => thread.profile)
      .sort((left, right) => (right.lastMessage?.id || "").localeCompare(left.lastMessage?.id || ""));
  }, [profilesById, workspace.chatThreads]);

  const activeThread = chatThreads.find((thread) => thread.id === workspace.activeThreadId) || chatThreads[0] || null;

  useEffect(() => {
    if (!workspace.activeProfileId && scoredProfiles[0]) {
      setWorkspace((current) => ({ ...current, activeProfileId: scoredProfiles[0].id }));
    }
  }, [scoredProfiles, workspace.activeProfileId]);

  useEffect(() => {
    if (!workspace.activeThreadId && chatThreads[0]) {
      setWorkspace((current) => ({ ...current, activeThreadId: chatThreads[0].id }));
    }
  }, [chatThreads, workspace.activeThreadId]);

  function updateFilters(field, value) {
    setWorkspace((current) => ({
      ...current,
      discoveryFilters: {
        ...current.discoveryFilters,
        [field]: value,
      },
    }));
  }

  function resetFilters() {
    setWorkspace((current) => ({
      ...current,
      discoveryFilters: { ...DEFAULT_DISCOVERY_FILTERS },
    }));
  }

  function toggleShortlist(profileId) {
    setWorkspace((current) => {
      const shortlistIds = current.shortlistIds.includes(profileId)
        ? current.shortlistIds.filter((id) => id !== profileId)
        : [...current.shortlistIds, profileId];

      return {
        ...current,
        shortlistIds,
        activeProfileId: profileId,
      };
    });
  }

  function openThreadWithProfile(profileId) {
    const profile = profilesById[profileId];
    if (!profile) {
      return;
    }

    setWorkspace((current) => {
      const existingThread = current.chatThreads.find((thread) => thread.profileId === profileId);
      const nextThread = existingThread || buildThreadForProfile(profile);
      const chatThreads = existingThread ? current.chatThreads : [nextThread, ...current.chatThreads];

      return {
        ...current,
        activeView: "chat",
        activeProfileId: profileId,
        activeThreadId: nextThread.id,
        chatThreads,
      };
    });
  }

  function expressInterest(profileId) {
    setWorkspace((current) => {
      const profile = profilesById[profileId];
      if (!profile) {
        return current;
      }

      const sentInterestIds = current.sentInterestIds.includes(profileId)
        ? current.sentInterestIds
        : [...current.sentInterestIds, profileId];

      const hasThread = current.chatThreads.some((thread) => thread.profileId === profileId);
      const chatThreads = hasThread
        ? current.chatThreads
        : [buildThreadForProfile(profile), ...current.chatThreads];

      return {
        ...current,
        sentInterestIds,
        activeView: "chat",
        activeProfileId: profileId,
        activeThreadId: hasThread ? current.chatThreads.find((thread) => thread.profileId === profileId)?.id || current.activeThreadId : `thread-${profileId}`,
        chatThreads,
      };
    });
  }

  function sendMessage(event) {
    event.preventDefault();
    const text = draftMessage.trim();
    if (!text || !activeThread) {
      return;
    }

    setWorkspace((current) => ({
      ...current,
      chatThreads: current.chatThreads.map((thread) => (
        thread.id === activeThread.id
          ? {
            ...thread,
            unreadCount: 0,
            messages: [
              ...thread.messages,
              {
                id: `${thread.id}-${thread.messages.length + 1}`,
                sender: "me",
                text,
                sentAt: "Just now",
              },
            ],
          }
          : thread
      )),
    }));
    setDraftMessage("");
  }

  function updateCurrentUser(field, value) {
    setWorkspace((current) => ({
      ...current,
      currentUser: {
        ...current.currentUser,
        [field]: value,
      },
    }));
  }

  function updateCurrentUserPreference(field, value) {
    setWorkspace((current) => ({
      ...current,
      currentUser: {
        ...current.currentUser,
        agePreference: {
          ...current.currentUser.agePreference,
          [field]: Number(value),
        },
      },
    }));
  }

  const metrics = [
    { label: "Profile completion", value: `${profileCompletion}%` },
    { label: "Shortlisted profiles", value: String(workspace.shortlistIds.length) },
    { label: "Open chats", value: String(chatThreads.length) },
    { label: "Verified profiles", value: String(MATRIMONY_PROFILES.filter((profile) => profile.verified).length) },
  ];

  return (
    <div className="main-app matrimony-app-shell">
      <header className="top-bar matrimony-top-shell">
        <div className="top-bar-pattern">♥</div>
        <div className="top-bar-greeting">indian-matrimony-app.vercel.app</div>
        <div className="top-bar-names">Matrimony Workspace</div>
        <div className="matrimony-top-summary">
          Manage your profile, search serious prospects, shortlist strong matches, and move respectful conversations into a focused inbox.
        </div>
        <div className="top-bar-meta matrimony-top-meta">
          <div className="top-bar-chip">💍 {currentUser.fullName}</div>
          <div className="top-bar-chip">✨ {profileCompletion}% complete</div>
          <div className="top-bar-chip">💬 {chatThreads.length} open chats</div>
          <a className="top-bar-chip top-bar-chip-button matrimony-top-link" href="/home">
            Home
          </a>
          <button
            type="button"
            className="top-bar-chip top-bar-chip-button matrimony-top-link"
            onClick={() => setWorkspace((current) => ({ ...current, activeView: "discover" }))}
          >
            Browse profiles
          </button>
        </div>
      </header>

      <div className="content-area matrimony-content-area">
        <main className="matrimony-layout">
          <aside className="matrimony-sidebar">
          <section className="matrimony-panel">
            <p className="matrimony-panel-label">Welcome back</p>
            <h2>{currentUser.fullName}</h2>
            <p className="matrimony-panel-copy">
              {currentUser.profession} in {currentUser.city} looking for {currentUser.expectations.toLowerCase()}
            </p>
            <div className="matrimony-completion-track" aria-hidden="true">
              <span style={{ width: `${profileCompletion}%` }} />
            </div>
            <p className="matrimony-completion-label">{profileCompletion}% profile complete</p>
          </section>

          <section className="matrimony-panel matrimony-metrics-panel">
            {metrics.map((metric) => (
              <div key={metric.label} className="matrimony-metric">
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
              </div>
            ))}
          </section>
          </aside>

          <section className={`matrimony-main${workspace.activeView === "profile" ? " is-profile-view" : ""}`}>
          {workspace.activeView === "discover" && (
            <div className="matrimony-content-stack">
              <section className="matrimony-panel">
                <div className="matrimony-section-header">
                  <div>
                    <p className="matrimony-panel-label">Discovery</p>
                    <h2>Search profiles with intent</h2>
                  </div>
                  <button type="button" className="matrimony-secondary-button" onClick={resetFilters}>
                    Reset filters
                  </button>
                </div>

                <div className="matrimony-filter-grid">
                  <label>
                    Search
                    <input
                      type="text"
                      value={workspace.discoveryFilters.query}
                      onChange={(event) => updateFilters("query", event.target.value)}
                      placeholder="Name, city, profession"
                    />
                  </label>

                  <label>
                    City
                    <select value={workspace.discoveryFilters.city} onChange={(event) => updateFilters("city", event.target.value)}>
                      <option value="Any">Any</option>
                      {profileOptions.cities.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Community
                    <select value={workspace.discoveryFilters.community} onChange={(event) => updateFilters("community", event.target.value)}>
                      <option value="Any">Any</option>
                      {profileOptions.communities.map((community) => (
                        <option key={community} value={community}>
                          {community}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Profession
                    <select value={workspace.discoveryFilters.profession} onChange={(event) => updateFilters("profession", event.target.value)}>
                      <option value="Any">Any</option>
                      {profileOptions.professions.map((profession) => (
                        <option key={profession} value={profession}>
                          {profession}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Min age
                    <input
                      type="number"
                      min="18"
                      max="60"
                      value={workspace.discoveryFilters.ageMin}
                      onChange={(event) => updateFilters("ageMin", Number(event.target.value))}
                    />
                  </label>

                  <label>
                    Max age
                    <input
                      type="number"
                      min="18"
                      max="60"
                      value={workspace.discoveryFilters.ageMax}
                      onChange={(event) => updateFilters("ageMax", Number(event.target.value))}
                    />
                  </label>
                </div>

                <label className="matrimony-checkbox">
                  <input
                    type="checkbox"
                    checked={workspace.discoveryFilters.verifiedOnly}
                    onChange={(event) => updateFilters("verifiedOnly", event.target.checked)}
                  />
                  Only show verified profiles
                </label>
              </section>

              <section className="matrimony-card-grid" aria-label="Search results">
                {filteredProfiles.map((profile) => (
                  <article key={profile.id} className="matrimony-profile-card">
                    <div className="matrimony-profile-topline">
                      <div>
                        <h3>{profile.fullName}</h3>
                        <p>
                          {profile.age} yrs • {profile.city} • {profile.profession}
                        </p>
                      </div>
                      <div className="matrimony-score-badge">{profile.compatibility.score}% match</div>
                    </div>

                    <div className="matrimony-tag-row">
                      <span>{profile.community}</span>
                      <span>{profile.education}</span>
                      <span>{profile.intent}</span>
                      {profile.verified && <span className="is-verified">Verified</span>}
                    </div>

                    <p className="matrimony-profile-copy">{profile.bio}</p>
                    <p className="matrimony-card-meta">{profile.photos} photos • {profile.lastActive}</p>

                    <div className="matrimony-card-actions">
                      <button type="button" className="matrimony-secondary-button" onClick={() => setWorkspace((current) => ({ ...current, activeProfileId: profile.id }))}>
                        View profile
                      </button>
                      <button type="button" className="matrimony-secondary-button" onClick={() => toggleShortlist(profile.id)}>
                        {profile.isShortlisted ? "Remove shortlist" : "Shortlist"}
                      </button>
                      <button type="button" className="matrimony-primary-button" onClick={() => expressInterest(profile.id)}>
                        {profile.hasSentInterest ? "Open chat" : "Send interest"}
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            </div>
          )}

          {workspace.activeView === "matches" && (
            <div className="matrimony-content-stack">
              <section className="matrimony-panel">
                <div className="matrimony-section-header">
                  <div>
                    <p className="matrimony-panel-label">Shortlist</p>
                    <h2>Your active match pipeline</h2>
                  </div>
                </div>

                <div className="matrimony-split-grid">
                  <div className="matrimony-mini-list">
                    <h3>Shortlisted profiles</h3>
                    {shortlistProfiles.length === 0 && <p className="matrimony-empty-state">No profiles shortlisted yet. Save profiles from Discover to track them here.</p>}
                    {shortlistProfiles.map((profile) => (
                      <button key={profile.id} type="button" className="matrimony-mini-card" onClick={() => setWorkspace((current) => ({ ...current, activeProfileId: profile.id }))}>
                        <strong>{profile.fullName}</strong>
                        <span>{profile.compatibility.score}% compatibility</span>
                        <small>{profile.city} • {profile.profession}</small>
                      </button>
                    ))}
                  </div>

                  <div className="matrimony-mini-list">
                    <h3>Recommended next</h3>
                    {recommendedProfiles.map((profile) => (
                      <div key={profile.id} className="matrimony-mini-card is-static">
                        <strong>{profile.fullName}</strong>
                        <span>{profile.compatibility.score}% compatibility</span>
                        <small>{profile.compatibility.reasons[0] || "Strong overlap with your preferences"}</small>
                        <div className="matrimony-inline-actions">
                          <button type="button" className="matrimony-secondary-button" onClick={() => toggleShortlist(profile.id)}>
                            Shortlist
                          </button>
                          <button type="button" className="matrimony-primary-button" onClick={() => expressInterest(profile.id)}>
                            Connect
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}

          {workspace.activeView === "chat" && (
            <section className="matrimony-panel matrimony-chat-shell">
              <div className="matrimony-chat-list">
                <div className="matrimony-section-header">
                  <div>
                    <p className="matrimony-panel-label">Conversations</p>
                    <h2>Private chat</h2>
                  </div>
                </div>

                {chatThreads.map((thread) => (
                  <button
                    key={thread.id}
                    type="button"
                    className={`matrimony-thread-item${activeThread?.id === thread.id ? " is-active" : ""}`}
                    onClick={() => setWorkspace((current) => ({ ...current, activeThreadId: thread.id, activeProfileId: thread.profileId }))}
                  >
                    <strong>{thread.profile.fullName}</strong>
                    <span>{thread.lastMessage?.text || "Start the conversation"}</span>
                    <small>{thread.profile.city} • {thread.profile.profession}</small>
                  </button>
                ))}
              </div>

              <div className="matrimony-chat-panel">
                {activeThread ? (
                  <>
                    <div className="matrimony-chat-header">
                      <div>
                        <h3>{activeThread.profile.fullName}</h3>
                        <p>{activeThread.profile.intent} • {activeThread.profile.lastActive}</p>
                      </div>
                      <button type="button" className="matrimony-secondary-button" onClick={() => setWorkspace((current) => ({ ...current, activeProfileId: activeThread.profileId }))}>
                        View profile
                      </button>
                    </div>

                    <div className="matrimony-message-list">
                      {activeThread.messages.map((message) => (
                        <div key={message.id} className={`matrimony-message${message.sender === "me" ? " is-me" : ""}`}>
                          <p>{message.text}</p>
                          <span>{message.sentAt}</span>
                        </div>
                      ))}
                    </div>

                    <form className="matrimony-chat-composer" onSubmit={sendMessage}>
                      <textarea
                        value={draftMessage}
                        onChange={(event) => setDraftMessage(event.target.value)}
                        placeholder="Write a respectful introduction or continue the conversation..."
                      />
                      <button type="submit" className="matrimony-primary-button">
                        Send
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="matrimony-empty-state">No chat selected yet.</div>
                )}
              </div>
            </section>
          )}

          {workspace.activeView === "profile" && (
            <div className="matrimony-content-stack">
              <section className="matrimony-panel">
                <p className="matrimony-panel-label">Profile preview</p>
                <h2>{currentUser.fullName}</h2>
                <p className="matrimony-panel-copy">
                  {currentUser.age} yrs • {currentUser.city} • {currentUser.profession}
                </p>
                <div className="matrimony-tag-row">
                  {(currentUser.languages || []).map((language) => (
                    <span key={language}>{language}</span>
                  ))}
                </div>
                <p className="matrimony-profile-copy">{currentUser.bio}</p>
                <p className="matrimony-inspector-note">{currentUser.expectations}</p>
              </section>

              <section className="matrimony-panel">
                <div className="matrimony-section-header">
                  <div>
                    <p className="matrimony-panel-label">Profile management</p>
                    <h2>Keep your profile decision-ready</h2>
                  </div>
                </div>

                <div className="matrimony-profile-form">
                  <label>
                    Full name
                    <input type="text" value={currentUser.fullName} onChange={(event) => updateCurrentUser("fullName", event.target.value)} />
                  </label>
                  <label>
                    Age
                    <input type="number" min="18" max="60" value={currentUser.age} onChange={(event) => updateCurrentUser("age", Number(event.target.value))} />
                  </label>
                  <label>
                    City
                    <input type="text" value={currentUser.city} onChange={(event) => updateCurrentUser("city", event.target.value)} />
                  </label>
                  <label>
                    Community
                    <input type="text" value={currentUser.community} onChange={(event) => updateCurrentUser("community", event.target.value)} />
                  </label>
                  <label>
                    Profession
                    <input type="text" value={currentUser.profession} onChange={(event) => updateCurrentUser("profession", event.target.value)} />
                  </label>
                  <label>
                    Education
                    <input type="text" value={currentUser.education} onChange={(event) => updateCurrentUser("education", event.target.value)} />
                  </label>
                  <label className="is-wide">
                    Bio
                    <textarea value={currentUser.bio} onChange={(event) => updateCurrentUser("bio", event.target.value)} />
                  </label>
                  <label className="is-wide">
                    Partner expectations
                    <textarea value={currentUser.expectations} onChange={(event) => updateCurrentUser("expectations", event.target.value)} />
                  </label>
                  <label className="is-wide">
                    Interests
                    <input
                      type="text"
                      value={formatListInput(currentUser.interests)}
                      onChange={(event) => updateCurrentUser("interests", parseCommaSeparatedList(event.target.value))}
                      placeholder="Reading, Travel, Fitness"
                    />
                  </label>
                  <label className="is-wide">
                    Languages
                    <input
                      type="text"
                      value={formatListInput(currentUser.languages)}
                      onChange={(event) => updateCurrentUser("languages", parseCommaSeparatedList(event.target.value))}
                      placeholder="English, Hindi"
                    />
                  </label>
                  <label className="is-wide">
                    Preferred cities
                    <input
                      type="text"
                      value={formatListInput(currentUser.preferredCities)}
                      onChange={(event) => updateCurrentUser("preferredCities", parseCommaSeparatedList(event.target.value))}
                      placeholder="Bangalore, Mumbai, Delhi"
                    />
                  </label>
                  <label className="is-wide">
                    Preferred professions
                    <input
                      type="text"
                      value={formatListInput(currentUser.preferredProfessions)}
                      onChange={(event) => updateCurrentUser("preferredProfessions", parseCommaSeparatedList(event.target.value))}
                      placeholder="Software Engineer, Entrepreneur"
                    />
                  </label>
                  <label>
                    Preferred min age
                    <input
                      type="number"
                      min="18"
                      max="60"
                      value={currentUser.agePreference.min}
                      onChange={(event) => updateCurrentUserPreference("min", event.target.value)}
                    />
                  </label>
                  <label>
                    Preferred max age
                    <input
                      type="number"
                      min="18"
                      max="60"
                      value={currentUser.agePreference.max}
                      onChange={(event) => updateCurrentUserPreference("max", event.target.value)}
                    />
                  </label>
                </div>
              </section>
            </div>
          )}
          </section>

          {workspace.activeView !== "profile" && (
          <aside className="matrimony-inspector">
          <section className="matrimony-panel">
            <p className="matrimony-panel-label">
              {workspace.activeView === "chat" ? "Conversation focus" : "Selected profile"}
            </p>

            {selectedProfile ? (
              <>
                <div className="matrimony-profile-topline">
                  <div>
                    <h2>{selectedProfile.fullName}</h2>
                    <p className="matrimony-panel-copy">
                      {selectedProfile.age} yrs • {selectedProfile.city} • {selectedProfile.profession}
                    </p>
                  </div>
                  <div className="matrimony-score-badge">
                    {calculateCompatibility(currentUser, selectedProfile).score}% match
                  </div>
                </div>

                <div className="matrimony-tag-row">
                  <span>{selectedProfile.community}</span>
                  <span>{selectedProfile.education}</span>
                  <span>{selectedProfile.height}</span>
                  {selectedProfile.verified && <span className="is-verified">Verified</span>}
                </div>

                <p className="matrimony-profile-copy">{selectedProfile.bio}</p>
                <div className="matrimony-inspector-block">
                  <h3>Why this could work</h3>
                  <ul>
                    {calculateCompatibility(currentUser, selectedProfile).reasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </div>
                <div className="matrimony-inspector-block">
                  <h3>Family and expectations</h3>
                  <p>{selectedProfile.family}</p>
                  <p>{selectedProfile.expectations}</p>
                </div>
                <div className="matrimony-inline-actions">
                  <button type="button" className="matrimony-secondary-button" onClick={() => toggleShortlist(selectedProfile.id)}>
                    {workspace.shortlistIds.includes(selectedProfile.id) ? "Remove shortlist" : "Shortlist"}
                  </button>
                  <button type="button" className="matrimony-primary-button" onClick={() => openThreadWithProfile(selectedProfile.id)}>
                    Open chat
                  </button>
                </div>
              </>
            ) : (
              <p className="matrimony-empty-state">Select a profile to view details.</p>
            )}
          </section>
          </aside>
          )}
        </main>
      </div>

      <div className="bottom-nav" aria-label="Matrimony workspace navigation">
        {APP_VIEWS.map((view) => (
          <div
            key={view.id}
            className={`nav-item${workspace.activeView === view.id ? " active" : ""}`}
            onClick={() => setWorkspace((current) => ({ ...current, activeView: view.id }))}
          >
            <div className="nav-icon">
              <NavIcon name={view.icon} />
            </div>
            <div className="nav-label">{view.label}</div>
            {workspace.activeView === view.id && <div className="nav-active-dot" />}
          </div>
        ))}
      </div>

      <LegalFooter hasBottomNav={true} onOpenFeedback={() => setShowFeedbackModal(true)} aboutLabel="About indian-matrimony-app.vercel.app" />
      {showFeedbackModal && <FeedbackModal onClose={() => setShowFeedbackModal(false)} />}
    </div>
  );
}
