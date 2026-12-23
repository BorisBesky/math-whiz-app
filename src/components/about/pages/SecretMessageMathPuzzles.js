import React from 'react';
import { Link } from 'react-router-dom';
import { Calculator, KeyRound, PenTool, Sparkles } from 'lucide-react';
import { CallToAction, Callout, FeatureCard, PageWrapper, RelatedPages } from '../SharedComponents';

const SecretMessageMathPuzzles = () => (
  <PageWrapper>
    <header>
      <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
        Secret Message Math Puzzles for Kids
      </h1>
      <p className="mt-4 text-lg text-gray-600 max-w-3xl">
        Secret Message turns arithmetic practice into a decoding challenge. Students solve a math
        clue, use the answer to unlock a letter, and gradually reveal an encouraging message.
        It is a free bonus activity inside Math Whiz for 3rd and 4th grade learners.
      </p>
    </header>

    <section aria-label="Secret Message walkthrough" className="rounded-2xl border border-teal-200 bg-teal-50 p-5 sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-wide text-teal-800">Try a sample clue</p>
      <div className="mt-4 overflow-hidden rounded-xl border border-teal-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-teal-100 bg-teal-700 px-4 py-3 text-white">
          <KeyRound size={20} aria-hidden="true" />
          <span className="font-bold">Secret Message</span>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <div className="rounded-lg bg-blue-50 p-4">
            <p className="text-sm font-semibold text-blue-900">1. Solve the math clue</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">48 ÷ 6 = ?</p>
            <p className="mt-2 text-sm text-gray-600">Solve the clue to unlock its matching letter.</p>
          </div>
          <div className="rounded-lg bg-yellow-50 p-4">
            <p className="text-sm font-semibold text-yellow-900">2. Use the number–letter key</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">8 = S</p>
            <p className="mt-2 text-sm text-gray-600">Tap S to reveal every space marked 8.</p>
          </div>
        </div>
        <div className="mx-5 mb-5 rounded-lg bg-gray-50 p-4 text-center text-gray-700">
          <p className="mb-2 text-sm font-semibold">Part of the message revealed</p>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 font-mono text-base sm:text-lg" aria-hidden="true">
            <span>S _ _ _</span>
            <span>_ _ _ _ _ _ S</span>
          </div>
          <span className="sr-only">Two words: four letters and seven letters. The first and last letters are S.</span>
        </div>
      </div>
      <p className="mt-4 text-sm text-teal-900">
        In this example, 48 ÷ 6 = 8. Tap S to reveal both matching letters. Solve more clues
        to uncover the rest of the message.
      </p>
    </section>

    <section>
      <h2 className="text-2xl font-bold text-gray-900 mb-4">How the puzzle works</h2>
      <div className="grid sm:grid-cols-2 gap-6">
        <FeatureCard
          icon={<Calculator size={24} className="text-teal-700" />}
          title="Solve one clue at a time"
          description="Each clue asks students to find a number using grade-appropriate arithmetic. Hints are available when a learner needs a nudge."
          color="green"
        />
        <FeatureCard
          icon={<KeyRound size={24} className="text-teal-700" />}
          title="Match numbers and letters"
          description="A private number–letter key makes the answer meaningful: students place the unlocked letter everywhere that number appears in the message."
          color="green"
        />
        <FeatureCard
          icon={<Sparkles size={24} className="text-teal-700" />}
          title="Reveal a message"
          description="Every solved pair reveals more of a short message about curiosity, learning, kindness, or discovery."
          color="green"
        />
        <FeatureCard
          icon={<PenTool size={24} className="text-teal-700" />}
          title="Sketch when thinking helps"
          description="Students can open the Math Whiz sketch overlay to draw out an idea or work through a clue before submitting an answer."
          color="green"
        />
      </div>
    </section>

    <Callout color="green">
      <h2 className="text-xl font-bold text-gray-900 mb-3">Practice that stays fresh</h2>
      <p className="text-gray-700 leading-relaxed">
        Completed messages are saved for signed-in students and do not repeat within the current
        batch. The activity also adjusts its clue complexity based on a student’s progress, so it
        can remain a useful complement to regular{' '}
        <Link to="/about/adaptive-math-app" className="text-blue-600 hover:underline">adaptive math practice</Link>.
      </p>
    </Callout>

    <section>
      <h2 className="text-2xl font-bold text-gray-900 mb-4">A playful addition to real math practice</h2>
      <p className="text-gray-600 leading-relaxed">
        Secret Message is designed as an optional extra, not a replacement for focused topic practice.
        Learners can return to multiplication, division, fractions, geometry, and other standards-aligned
        topics whenever they are ready. For more ways Math Whiz makes practice engaging, see our{' '}
        <Link to="/about/fun-math-app-elementary" className="text-blue-600 hover:underline">fun math app for elementary kids</Link>{' '}
        and{' '}
        <Link to="/about/math-app-with-rewards" className="text-blue-600 hover:underline">math rewards overview</Link>.
      </p>
    </section>

    <CallToAction />
    <RelatedPages slugs={['fun-math-app-elementary', 'adaptive-math-app', 'math-app-with-rewards', 'best-math-app-3rd-grade']} />
  </PageWrapper>
);

export default SecretMessageMathPuzzles;
