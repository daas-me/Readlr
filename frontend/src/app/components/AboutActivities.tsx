import { useRef, useState } from "react";
import { motion, useScroll, useTransform, type MotionStyle } from "motion/react";
import { ArrowRight, Check, Hand, Lightbulb, RotateCcw, Volume2 } from "lucide-react";
import { ReadingWorldBackdrop } from "./ReadingWorldBackdrop";
import { CharacterCompanion } from "./CharacterCompanion";
import type { MiloAppearance } from "../../hooks/miloAppearance";
import { ReadingAnchorArt } from "./ReadingAnchorArt";
import { RewardStickerArt } from "./RewardStickerArt";
import type { SceneProps } from "./AboutShowcase";

export function useSample() {
  const clip = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  function stop() {
    clip.current?.pause();
    setPlaying(false);
    setFailed(false);
  }
  function play(name: string) {
    const audio = clip.current;
    if (!audio) return;
    stop();
    audio.src = "/audio/milo-voice/" + name + ".wav";
    void audio.play().catch(error => { if (error.name !== "AbortError") setFailed(true); });
  }
  const player = <>
    <audio ref={clip} preload="none" onPlaying={()=>setPlaying(true)} onEnded={()=>setPlaying(false)}/>
    {failed && <span className="ra-error" role="status">Audio unavailable. Please try again.</span>}
  </>;
  return { play, stop, player, playing, failed };
}

const vowels = [
  { word: "apple", color: "#ffc9d6" },
  { word: "egg", color: "#ffe49a" },
  { word: "insect", color: "#bbefdb" },
  { word: "octopus", color: "#dfd0ff" },
  { word: "umbrella", color: "#bfe9ff" },
];

export function SoundLibrary({ root, still }: SceneProps) {
  const [current, setCurrent] = useState("");
  const { play, player, playing } = useSample();
  return <section className="ra-sounds" id="sounds">
    <div className="ra-inner">
      <span className="ra-label">The Sound Library</span>
      <h2>Meet the short vowels.</h2>
      <p>Pick a picture to hear Milo introduce its first sound.</p>
      <div className="ra-keys">
        {vowels.map(({ word, color }, i) => {
          const letter = word[0];
          const clip = "short-" + letter + (letter === "a" ? "-opens-wide-in-" : "-starts-") + word;
          return <motion.div key={word} initial={still ? false : { opacity: 0, y: 65, rotate: 8 }}
            whileInView={{opacity: 1, y: 0, rotate: 0}} viewport={{root, once: true, amount: .12}}
            transition={{delay:still ? 0 : i*.085, duration:still ? 0 : .55}}>
            <button aria-label={"Hear short " + letter + " in " + word} data-playing={playing && current === word}
              onClick={()=>{ setCurrent(word); play(clip); }} style={{backgroundColor:color}}>
              <span className="ra-vowel">{letter}</span><Volume2 size={20}/>
              <ReadingAnchorArt word={word}/><strong>{word}</strong>
            </button>
          </motion.div>;
        })}
      </div>
      {player}
    </div>
  </section>;
}

export function TourPreview({ root, still, look }: SceneProps & { look: MiloAppearance }) {
  const scene = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ container: root, target: scene, offset: ["start end", "end end"] });
  const frame = useTransform(scrollYProgress, [0, .44], [1, 0]);
  const x = useTransform(scrollYProgress, [.56, .88], ["0%", "-132%"]);
  const y = useTransform(scrollYProgress, [.56, .71, .88], ["0%", "36%", "120%"]);
  const scale = useTransform(scrollYProgress, [.52, .59, .75, .88], [1, 1.06, .94, .65]);
  const rotate = useTransform(scrollYProgress, [.56, .74, .88], [0, -10, 0]);
  const matched = useTransform(scrollYProgress, [.86, .94], [0, 1]);
  const hand = useTransform(scrollYProgress, [.42, .5, .86, .9], [0, 1, 1, 0]);
  return <section id="tour" className="ra-tour" ref={scene}>
    <motion.div className="ra-pin" style={{"--frame":still ? 0 : frame, "--hand":hand, "--matched":still ? 1 : matched} as MotionStyle}>
      <ReadingWorldBackdrop bookFocus/>
      <div className="ra-caption">
        <span className="ra-label">Book 1 guided tour</span>
        <h2>Milo shows the way.</h2>
        <p>Milo matches an apple to its first letter. Then it’s the reader’s turn.</p>
      </div>
      <div className="ra-match" role="img" aria-label="Milo matches the picture of an apple to the letter a.">
        <div className="ra-coach">
          <CharacterCompanion appearance={look} state="encouraging" gesture="point" reducedMotion={still}/>
        </div>
        {["top","mango","apple"].map(word => <motion.div className="ra-piece" key={word}
          style={word !== "apple" ? undefined : still ? {x:"-132%",y:"120%",scale:.65} : {x,y,scale,rotate}}>
          <ReadingAnchorArt word={word}/><b>{word}</b>
          {word === "apple" && !still && <span><Hand/></span>}
        </motion.div>)}
        {["m","a","t"].map(letter => <div className="ra-slot" key={letter}>
          {letter}
          {letter === "a" && <span><Check size={24}/></span>}
        </div>)}
      </div>
    </motion.div>
  </section>;
}

const puzzles = [
  { word: "sit", clue: "Please ___ on the chair." },
  { word: "sat", clue: "Yesterday, I ___ on the rug." },
  { word: "set", clue: "Let’s ___ the table for dinner." },
];

export function LanternLane({ root, still }: SceneProps) {
  const scene = useRef<HTMLElement>(null);
  const {scrollYProgress} = useScroll({container:root, target:scene, offset:["start end", "end start"]});
  const scale = useTransform(scrollYProgress,[0,.45,1],[1.24,1,1.08]);
  const { play, stop, player, failed } = useSample();
  const [round, setRound] = useState(0);
  const [guess, setGuess] = useState("");
  const [hint, setHint] = useState(false);
  const { word, clue } = puzzles[round];
  const correct = guess === word[1];
  const done = correct && round === puzzles.length-1;
  const lit = round + Number(correct);
  function advance() {
    stop();
    setGuess("");
    setHint(false);
    setRound(done ? 0 : round + 1);
  }
  return <section className="ra-lane" id="lantern" ref={scene}>
    <motion.img alt="" src="/lantern-lane.webp" loading="lazy" className="ra-night" style={{scale:still?1:scale}}/>
    <div className="ra-puzzle">
      <span className="ra-label">A taste of Book 2</span>
      <h2>Light up Lantern Lane.</h2>
      <div className="ra-lights" aria-label={lit + " of 3 lanterns lit"} role="img">
        {puzzles.map((item, i) => <div key={item.word} data-lit={lit > i}>
          <RewardStickerArt design="lantern" finish="object"/>
        </div>)}
      </div>
      <div aria-live="polite" className="ra-prompt">
        <h3>{done ? "All three lanterns are glowing!" : correct ? "You lit a lantern!" : "Which vowel is missing?"}</h3>
        <p>{correct ? (done ? "You found sit, sat and set." : "You made the word " + word + ".")
          : (failed || hint) ? clue : guess ? "Try again. Listen for the middle sound." : "Listen for the middle sound in word " + (round+1) + " of 3."}</p>
      </div>
      <div className="ra-missing" aria-label={correct ? word : "s, missing vowel, t"}>
        s<span>{correct ? guess : "?"}</span>t
      </div>
      <div className="ra-answers">
        {correct ? <button className="ra-secondary" onClick={advance}>{done ? <>Play again <RotateCcw size={18}/></> : <>Next word <ArrowRight size={18}/></>}</button>
        : ["a","e","i"].map(vowel => <button key={vowel} data-tried={guess===vowel} onClick={() => {setHint(false);setGuess(vowel);}}>{vowel}</button>)}
      </div>
      <div className="ra-aids">
        <button onClick={() => play("listen-to-the-middle-of-" + word)}><Volume2 size={20}/> Hear the word</button>
        {!correct && !failed && <button aria-pressed={hint} onClick={()=>setHint(!hint)}><Lightbulb size={18}/> {hint ? "Hide clue" : "Clue"}</button>}
        {correct && <span><Check size={18}/> {lit} of 3</span>}
      </div>
      {player}
    </div>
  </section>;
}
