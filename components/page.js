"use client";

import { useState, useRef, useEffect } from "react";
import { generateReport } from "../lib/report";

// The key we use to store tags in the browser's localStorage.
const STORAGE_KEY = "rolling-coach-tags";

// Positions that have a clear top/bottom side.
const TOP_POSITIONS = ["Mount (top)", "Side Control (top)", "Back Control (top)", "Guard (top)", "Half Guard (top)"];
const BOTTOM_POSITIONS = [
  "Mounted (bottom)",
  "Side Control (bottom)",
  "Back Control (bottom)",
  "Guard (bottom)",
  "Half Guard (bottom)",
];

export default function Home() {
  // videoUrl holds a temporary local URL pointing at the file the user picked.
  // It starts as null, meaning "no video chosen yet".
  const [videoUrl, setVideoUrl] = useState(null);

  // tags is the running list of everything we've logged: { label, time }
  const [tags, setTags] = useState([]);

  // videoRef gives us direct access to the <video> DOM element so we can
  // read its currentTime (in seconds) when a tag button is clicked.
  const videoRef = useRef(null);

  // report holds the generated stats/summary, or null until the user
  // clicks "Generate Report".
  const [report, setReport] = useState(null);

  // This ref tracks whether we've finished loading from localStorage.
  // We use a ref (not state) because changing it shouldn't trigger a re-render.
  const hasLoaded = useRef(false);

  // Load saved tags from localStorage once the component mounts in the browser.
  // This runs AFTER the first render, so the server and browser both start
  // with [] and avoid the hydration mismatch.
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    console.log("Loading from localStorage:", saved);
    if (saved) {
      setTags(JSON.parse(saved));
    }
    hasLoaded.current = true;
  }, []); // empty array = run once on mount, never again

  // Whenever tags changes, save to localStorage — but only after the initial
  // load has completed, so we don't overwrite saved data with an empty array.
  useEffect(() => {
    if (!hasLoaded.current) return;
    console.log("Saving to localStorage:", tags);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tags));
  }, [tags]);

  function handleClearTags() {
    const confirmed = window.confirm("Clear all logged tags? This can't be undone.");
    if (!confirmed) return;
    setTags([]);
    setReport(null);
  }

  function handleGenerateReport() {
    const video = videoRef.current;
    const videoDuration = video ? video.duration : 0;
    const result = generateReport(tags, videoDuration);
    setReport(result);
  }

  function handleFileChange(event) {
    const file = event.target.files[0];
    if (!file) return;

    // URL.createObjectURL turns the picked file into a URL the <video> tag
    // can play directly, without uploading it anywhere.
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
  }

  function handleTag(label) {
    const video = videoRef.current;
    if (!video) return;

    const newTag = { label, time: video.currentTime };

    // Add the new tag to the end of the list, keeping previous ones.
    setTags((prevTags) => [...prevTags, newTag]);
  }

  // Turns 92.4 seconds into "1:32" for display.
  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60)
      .toString()
      .padStart(2, "0");
    return `${mins}:${secs}`;
  }

  return (
    <main className="page">
      <p className="eyebrow">Roll Review</p>
      <h1 className="title">Rolling Coach</h1>
      <p className="subtitle">Upload footage of a roll, tag positions as they happen, get a breakdown.</p>

      {!videoUrl && (
        <div className="upload-box">
          <input type="file" accept="video/*" onChange={handleFileChange} />
          {tags.length > 0 && (
            <p className="restore-note">
              You have {tags.length} saved tag{tags.length === 1 ? "" : "s"} from before. Re-select the same video to
              continue, or clear tags below to start fresh.
            </p>
          )}
        </div>
      )}

      {videoUrl && (
        <div>
          <div className="video-frame">
            <video ref={videoRef} src={videoUrl} controls />
          </div>

          <p className="section-label">Tag a position</p>
          <div className="position-grid">
            <div className="col top">
              <p className="col-heading">Top</p>
              {TOP_POSITIONS.map((position) => (
                <button key={position} className="tag-btn" onClick={() => handleTag(position)}>
                  {position.replace(" (top)", "")}
                </button>
              ))}
            </div>
            <div className="col bottom">
              <p className="col-heading">Bottom</p>
              {BOTTOM_POSITIONS.map((position) => (
                <button key={position} className="tag-btn" onClick={() => handleTag(position)}>
                  {position.replace(" (bottom)", "")}
                </button>
              ))}
            </div>
            <div className="row-extra">
              <button className="tag-btn standing" onClick={() => handleTag("Standing")}>
                Standing
              </button>
              <button className="tag-btn submission" onClick={() => handleTag("Submission Attempt")}>
                Submission Attempt
              </button>
            </div>
          </div>

          <p className="section-label">Tags logged ({tags.length})</p>
          <div className="tag-log">
            {tags.length === 0 && <p className="empty">No tags yet. Play the video and tap a position above.</p>}
            {tags.map((tag, index) => (
              <div className="tag-row" key={index}>
                <span className="time">{formatTime(tag.time)}</span>
                <span>{tag.label}</span>
              </div>
            ))}
          </div>

          {tags.length > 0 && (
            <button className="clear-btn" onClick={handleClearTags}>
              Clear tags (start a new roll)
            </button>
          )}

          <button className="generate-btn" onClick={handleGenerateReport} disabled={tags.length === 0}>
            Generate Report
          </button>

          {report && (
            <div className="report-card">
              <p className="section-label">Summary</p>
              <p className="report-summary">{report.summary}</p>

              <p className="section-label">Time per position</p>
              {Object.entries(report.positionTime).map(([label, seconds]) => (
                <div className="position-time-row" key={label}>
                  <span>{label}</span>
                  <span className="time">{formatTime(seconds)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
