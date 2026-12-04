import React from "react";

// One answer of a quiz question. After the question is answered the right answer turns
// green and a wrong pick turns red.
export default function Option({ text, state, disabled, onPick }) {
    return (
        <button type="button" className={'quiz-option' + (state ? ' ' + state : '')} disabled={disabled} onClick={onPick}>
            {text}{state === 'correct' ? '  (correct)' : state === 'wrong' ? '  (your answer)' : ''}
        </button>
    )
}
