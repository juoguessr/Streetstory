import { useState } from "react";
import { ArrowRight, CheckCircle2, RotateCcw, Trophy, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildQuiz, type QuizQuestion, type StreetHistoryEntry } from "@/lib/streets/history";

export default function StreetQuiz({ entries, onClose }: { entries: StreetHistoryEntry[]; onClose: () => void }) {
  const [questions, setQuestions] = useState<QuizQuestion[]>(() => buildQuiz(entries));
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const question = questions[index];
  const finished = index >= questions.length && questions.length > 0;

  function restart() {
    setQuestions(buildQuiz(entries));
    setIndex(0);
    setSelected(null);
    setScore(0);
  }

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="quiz-title" onClick={onClose}>
    <section className="max-h-[calc(100dvh-1.5rem)] w-full max-w-xl overflow-y-auto border border-rule bg-card text-card-foreground shadow-xl" onClick={(event) => event.stopPropagation()}>
      <header className="flex items-start justify-between gap-3 border-b border-rule p-4">
        <div><p className="kicker text-accent">Votre carnet de rues</p><h2 id="quiz-title" className="font-headline text-2xl font-black">Quiz de révision</h2></div>
        <Button variant="ghost" size="icon" aria-label="Fermer le quiz" onClick={onClose}><X /></Button>
      </header>
      <div className="p-4">
        {questions.length === 0 && <div className="py-6 text-center">
          <Trophy className="mx-auto mb-3 text-accent" />
          <p className="font-headline text-xl font-bold">Encore un peu de lecture !</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Ouvrez au moins deux articles de rues ou de lieux sur la carte. Le quiz vous demandera ensuite de retrouver leurs associations.</p>
          <Button variant="press" className="mt-4" onClick={onClose}>Retour à la carte</Button>
        </div>}
        {question && !finished && <>
          <div className="mb-4 flex items-center justify-between gap-3 text-xs text-muted-foreground"><span>Question {index + 1} / {questions.length}</span><span>Score : {score}</span></div>
          <h3 className="font-headline text-xl font-bold leading-snug">{question.prompt}</h3>
          {question.context && <blockquote className="mt-3 border-l-2 border-accent pl-3 text-sm italic leading-relaxed text-muted-foreground">« {question.context} »</blockquote>}
          <div className="mt-4 grid gap-2">
            {question.options.map((option) => {
              const correct = selected !== null && option === question.answer;
              const wrong = selected === option && option !== question.answer;
              return <Button key={option} variant={correct ? "press" : "paper"} className="h-auto min-h-11 w-full justify-start whitespace-normal py-2 text-left" disabled={selected !== null} onClick={() => { setSelected(option); if (option === question.answer) setScore((value) => value + 1); }}>
                <span className="flex-1">{option}</span>{correct && <CheckCircle2 aria-label="Bonne réponse" />}{wrong && <XCircle aria-label="Réponse incorrecte" />}
              </Button>;
            })}
          </div>
          {selected !== null && <div className="mt-4 border-t border-rule pt-3">
            <p role="status" className="text-sm font-semibold">{selected === question.answer ? "Bonne réponse !" : `La bonne réponse était « ${question.answer} ».`}</p>
            <Button variant="press" className="mt-3" onClick={() => { setIndex((value) => value + 1); setSelected(null); }}>{index + 1 === questions.length ? "Voir le score" : "Question suivante"}<ArrowRight /></Button>
          </div>}
        </>}
        {finished && <div className="py-6 text-center">
          <Trophy className="mx-auto mb-3 text-accent" size={40} />
          <p className="font-headline text-3xl font-black">{score} / {questions.length}</p>
          <p className="mt-2 text-sm text-muted-foreground">Votre mémoire des noms de rues se construit promenade après promenade.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2"><Button variant="press" onClick={restart}><RotateCcw />Rejouer</Button><Button variant="paper" onClick={onClose}>Retour à la carte</Button></div>
        </div>}
      </div>
    </section>
  </div>;
}
