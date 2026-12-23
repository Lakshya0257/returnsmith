import { useState, type KeyboardEvent } from 'react';
import { QUESTION_TYPES, type AgentQuestion } from '@shared/types';

/** Reads the questions out of an ask_questions tool call, live (JSON text) or saved (object). */
export const questionsFrom = (input: unknown): AgentQuestion[] | null => {
  let value = input;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  const list = (value as { questions?: unknown })?.questions;
  if (!Array.isArray(list)) return null;
  const questions = list.filter(
    (q): q is AgentQuestion =>
      !!q && typeof q.question === 'string' && QUESTION_TYPES.includes(q.type) && (q.type === 'text' || (Array.isArray(q.options) && q.options.length > 0)),
  );
  return questions.length ? questions : null;
};

type Answer = string | string[];

const isAnswered = (answer: Answer | undefined) => (Array.isArray(answer) ? answer.length > 0 : !!answer?.trim());

const answerText = (question: AgentQuestion, answer: Answer | undefined) => {
  if (isAnswered(answer)) return Array.isArray(answer) ? answer.join(', ') : answer!.trim();
  // A skipped free-text question means "nothing to add"; a skipped choice leaves it to the agent.
  return question.type === 'text' ? 'Left empty' : 'No preference, use your judgement';
};

/** The message the agent receives: every question with its answer. */
const composeAnswers = (questions: AgentQuestion[], answers: Record<number, Answer>) =>
  ['Here are my answers:', ...questions.map((q, i) => `${i + 1}. ${q.question}\n   → ${answerText(q, answers[i])}`)].join('\n');

interface Props {
  questions: AgentQuestion[];
  /** Only the latest, unanswered set can be filled in. */
  interactive: boolean;
  onSubmit?: (message: string) => void;
}

export const QuestionsCard = ({ questions, interactive, onSubmit }: Props) => {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});

  if (!interactive) {
    return (
      <div className="qs qs-done">
        <div className="qs-done-head">
          <QuestionIcon />
          <span>
            Asked {questions.length} {questions.length === 1 ? 'question' : 'questions'}
          </span>
        </div>
        <ol>
          {questions.map((q, i) => (
            <li key={i}>{q.question}</li>
          ))}
        </ol>
      </div>
    );
  }

  const question = questions[index];
  const answer = answers[index];
  const last = index === questions.length - 1;
  const anyAnswered = questions.some((_, i) => isAnswered(answers[i]));

  const setAnswer = (value: Answer) => setAnswers((current) => ({ ...current, [index]: value }));

  const pick = (option: string) => {
    if (question.type === 'mcq') {
      const chosen = Array.isArray(answer) ? answer : [];
      setAnswer(chosen.includes(option) ? chosen.filter((o) => o !== option) : [...chosen, option]);
    } else {
      setAnswer(answer === option ? '' : option);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).tagName === 'TEXTAREA' || !question.options) return;
    const n = Number(e.key);
    if (n >= 1 && n <= question.options.length) {
      e.preventDefault();
      pick(question.options[n - 1]);
    }
  };

  const selected = (option: string) => (Array.isArray(answer) ? answer.includes(option) : answer === option);

  return (
    <div className="qs" onKeyDown={onKeyDown} tabIndex={-1}>
      <div className="qs-head">
        <div>
          <p className="qs-question">{question.question}</p>
          {question.subHeading && <p className="qs-sub">{question.subHeading}</p>}
        </div>
        <span className="qs-count">
          {index + 1} of {questions.length}
        </span>
      </div>

      {question.type === 'text' || !question.options ? (
        <textarea
          className="qs-text"
          placeholder="Type your answer"
          value={typeof answer === 'string' ? answer : ''}
          onChange={(e) => setAnswer(e.target.value)}
          rows={3}
        />
      ) : (
        <div className="qs-options" role={question.type === 'mcq' ? 'group' : 'radiogroup'}>
          {question.options.map((option, i) => (
            <button
              key={option}
              type="button"
              role={question.type === 'mcq' ? 'checkbox' : 'radio'}
              aria-checked={selected(option)}
              className={`qs-option ${selected(option) ? 'on' : ''}`}
              onClick={() => pick(option)}
            >
              <span>{option}</span>
              <kbd>{i + 1}</kbd>
            </button>
          ))}
          {question.type === 'mcq' && <p className="qs-hint">Pick all that apply</p>}
        </div>
      )}

      <div className="qs-foot">
        <div className="qs-dots" aria-hidden="true">
          {questions.map((_, i) => (
            <i key={i} className={`${i === index ? 'now' : ''} ${isAnswered(answers[i]) ? 'done' : ''}`} />
          ))}
        </div>
        {index > 0 && (
          <button type="button" className="qs-btn ghost" onClick={() => setIndex((i) => i - 1)}>
            Previous
          </button>
        )}
        {last ? (
          <button type="button" className="qs-btn primary" disabled={!anyAnswered} onClick={() => onSubmit?.(composeAnswers(questions, answers))}>
            Send answers
          </button>
        ) : (
          <button type="button" className="qs-btn primary" onClick={() => setIndex((i) => i + 1)}>
            {isAnswered(answer) ? 'Next' : 'Skip'}
          </button>
        )}
      </div>
    </div>
  );
};

const QuestionIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" />
    <path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.4M12 16.6v.1" />
  </svg>
);
