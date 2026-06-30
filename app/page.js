"use client";

import { useState, useRef, useEffect } from "react";
import { generateReport } from "../lib/report";

const STORAGE_KEY = "rolling-coach-tags";

const TOP_POSITIONS = ["Mount (top)", "Side Control (top)", "Back Control (top)", "Guard (top)", "Half Guard (top)"];
const BOTTOM_POSITIONS = [
  "Mounted (bottom)",
  "Side Control (bottom)",
  "Back Control (bottom)",
  "Guard (bottom)",
  "Half Guard (bottom)",
];

export default function Home() {
  const [videoUrl, setVideoUrl] = useState(null);
  const [tags, setTags] = useState([]);
  const videoRef = useRef(null);
  const [report, setReport] = useState(null);

  // Load saved tags once on mount. Nothing else touches localStorage on load.
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      setTags(JSON.parse(saved));
    }
  }, []);

  function handleFileChange(event) {
    const file = event.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
  }

  function handleTag(label) {
    const video = videoRef.current;
    if (!video) return;

    const newTag = { label, time: video.currentTime };

    // Compute the new list, save it, then update state.
    // This avoids any race between saving and the tags state update.
    const newTags = [...tags, newTag];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(newTags));
    setTags(newTags);
  }

  function handleClearTags() {
    const confirmed = window.confirm("Clear all logged tags? This can't be undone.");
    if (!confirmed) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
    setTags([]);
    setReport(null);
  }

  function handleGenerateReport() {
    const video = videoRef.current;
    const videoDuration = video ? video.duration : 0;
    const result = generateReport(tags, videoDuration);
    setReport(result);
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60).toString().padStart(2, "0");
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
          {tags.length > 0 && (
            <button className="clear-btn" onClick={handleClearTags}>
              Clear tags (start a new roll)
            </button>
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
