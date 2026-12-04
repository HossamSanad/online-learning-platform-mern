import React, { useEffect, useState } from 'react';
import { currentUserId } from '../auth';

// Notes a trainee writes while following a course. They are kept in the browser
// (localStorage), one list per user and course, and can be downloaded as a text file.
const storageKey = (courseId) => 'notes:' + currentUserId() + ':' + courseId;

const readNotes = (courseId) => {
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey(courseId)));
        return Array.isArray(saved) ? saved : [];
    } catch (e) {
        return [];
    }
};

const download = (text, filename) => {
    const element = document.createElement("a");
    element.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    element.download = filename;
    element.click();
    URL.revokeObjectURL(element.href);
};

const Notes = ({ courseId, courseTitle }) => {
    const [notes, setNotes] = useState(() => readNotes(courseId));
    const [noteInput, setNoteInput] = useState('');

    useEffect(() => {
        localStorage.setItem(storageKey(courseId), JSON.stringify(notes));
    }, [notes, courseId]);

    const addNote = (event) => {
        event.preventDefault();
        const text = noteInput.trim();
        if (!text) return;
        setNotes([...notes, { id: Date.now() + '-' + notes.length, text, time: new Date().toLocaleString() }]);
        setNoteInput('');
    };

    const downloadAll = () => {
        const body = notes.map((note, i) => (i + 1) + '. ' + note.text + '\n   ' + note.time).join('\n\n');
        download('Notes: ' + (courseTitle || 'course') + '\n\n' + body + '\n', 'course-notes.txt');
    };

    return (
        <div className="stack">
            <form className="form" onSubmit={addNote}>
                <div className="field">
                    <label htmlFor="note-input">New note</label>
                    <textarea id="note-input" placeholder="Write a note about this lesson" value={noteInput}
                        onChange={(event) => setNoteInput(event.target.value)}></textarea>
                </div>
                <div className="row">
                    <button className="btn btn-sm" disabled={!noteInput.trim()}>Add note</button>
                    {notes.length > 0 && <button type="button" className="btn btn-secondary btn-sm" onClick={downloadAll}>Download all notes</button>}
                </div>
            </form>
            {notes.length === 0 ? (
                <p className="muted small">You have no notes for this course yet. Notes stay in this browser.</p>
            ) : (
                <div className="notes-grid">
                    {notes.map((note) => (
                        <div className="note" key={note.id}>
                            <p>{note.text}</p>
                            <div className="note-foot">
                                <span>{note.time}</span>
                                <span>
                                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => download(note.text + '\n', 'LectureNote.txt')}>Download</button>
                                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setNotes(notes.filter((n) => n.id !== note.id))}>Delete</button>
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Notes
