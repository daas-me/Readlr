import { useRef, useState, type CSSProperties, type RefObject } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionStyle } from "motion/react";
import { ArrowLeft, ArrowRight, BookOpen, Ear, Mic, Puzzle, Star, X } from "lucide-react";
import { LandmarkArt } from "./AdventureArt";
import { useSample } from "./AboutActivities";
import { READING_CHAPTERS } from "./aralCurriculum";
import { CHRONICLES } from "./chronicleContent";
import { BOOK_STICKER_DESIGNS, RewardStickerArt } from "./RewardStickerArt";

export interface SceneProps {
  root: RefObject<HTMLDivElement | null>;
  still: boolean;
}

const steps = [
  { icon: Ear, name: "Listen", title: "Start with the sounds.", copy: "Milo models the sounds. A child can hear them again, one at a time, before putting them together." },
  { icon: Puzzle, name: "Build", title: "Bring the letters together.", copy: "Three little tiles make sat. Swap the a for an i and listen to what changes." },
  { icon: Mic, name: "Speak", title: "Now it’s your turn.", copy: "The new word is sit. Children can read it aloud in Readlr, get a whole-word check and try again." },
];

export function WordStudio({ root, still }: SceneProps) {
  const track = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const { play, stop, player, playing } = useSample();
  const { scrollYProgress: progress } = useScroll({ container: root, target: track, offset: ["start start", "end end"] });
  const space = useTransform(progress, [0, .35], [1, 0]);
  const turn = useTransform(progress, [.52, .76], [0, 180]);
  const zoom = useTransform(progress, [.72, .89], [1, 1.1]);
  const next = step === 2;
  useMotionValueEvent(progress, "change", value => {
    if (!still) setStep(value < .24 ? 0 : value < .64 ? 1 : 2);
  });
  function goTo(index: number) {
    if (index === 0) play("listen-to-the-middle-of-sat");
    else stop();
    const el = track.current;
    const page = root.current;
    if (still || !el || !page) return setStep(index);
    const top = el.getBoundingClientRect().top + page.scrollTop;
    const pin = page.querySelector("header")!.offsetHeight;
    page.scrollTo({ top: top - pin + (el.offsetHeight - page.clientHeight + pin) * [0, .45, .91][index], behavior: "smooth" });
  }
  return <section className="ra-practice" id="practice" ref={track}>
    <div className="ra-pin">
      <span className="ra-label">How it works</span>
      <h2>From sounds to stories</h2>
      <div className="ra-switch">
        {steps.map(({ icon: Icon, name }, i) =>
          <button key={name} aria-pressed={i === step} data-playing={i === 0 && playing} onClick={() => goTo(i)}><Icon size={19}/>{name}</button>
        )}
      </div>
      <motion.div className="ra-demo" data-speaking={next} aria-hidden="true"
        style={{ "--space": still ? Number(step === 0) : space, scale: still ? 1 : zoom } as MotionStyle}>
        <div className="ra-tile">s</div>
        <motion.div className="ra-flip" style={{ rotateX: still ? (next ? 180 : 0) : turn }}>
          <div className="ra-tile">a</div><div className="ra-tile">i</div>
        </motion.div>
        <div className="ra-tile">t</div>
        {["left", "right"].map(side => <div className={"ra-wave " + side} key={side}>
          {[16, 42, 30, 65, 44, 25, 10].map((h, i) => <i key={h} style={{height:h + "%", animationDelay:-i*.16 + "s"}}/>)}
        </div>)}
      </motion.div>
      <div className="ra-line" aria-live="polite">
        <motion.div key={step} initial={still ? false : { y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <h3>{steps[step].title}</h3>
          <p>{steps[step].copy}</p>
        </motion.div>
        {player}
      </div>
    </div>
  </section>;
}

function Cover({ index }: { index: number }) {
  const book = CHRONICLES[index];
  return <span className="ra-book" style={{ backgroundColor: book.color }} aria-hidden="true">
    <small>Book {index + 1}</small>
    <strong>{READING_CHAPTERS[index].title}</strong>
    <span style={{ backgroundColor: book.light }}><LandmarkArt kind={book.emblem}/></span>
    <Star size={16} fill="#ffe180" color="#ffe180"/>
  </span>;
}

export function BookTrail({ root, still }: SceneProps) {
  const track = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const chapter = READING_CHAPTERS[index];
  const book = CHRONICLES[index];
  const count = READING_CHAPTERS.length;
  const { scrollYProgress } = useScroll({ container: root, target: track, offset: ["start end", "end end"] });
  // Each cover starts in a single stack, fans out, then settles in its own grid cell.
  const stack = useTransform(scrollYProgress, [.26, .56, .86], [1, .5, 0]);
  const fan = useTransform(scrollYProgress, [.26, .55, .87], [0, 1, 0]);
  function change(by: number) {
    setIndex(i => (i + by + count) % count);
  }
  return <section className="ra-shelf" id="books" ref={track}>
    <div className="ra-pin">
      <span className="ra-label">The Reading Chronicles</span>
      <h2>Ten books, one adventure.</h2>
      <p>Open a book to discover its story and the words inside.</p>
      <motion.div className="ra-collection" style={{ "--stack": still ? 0 : stack, "--fan": still ? 0 : fan } as MotionStyle}>
        {READING_CHAPTERS.map((item, i) =>
          <button key={item.id} aria-label={"Open Book " + (i+1) + ": " + item.title} aria-haspopup="dialog"
            style={{ "--col": i%5 - 2, "--row": i < 5 ? -.5 : .5, "--order": i, zIndex: count-i } as CSSProperties}
            onClick={() => { setIndex(i); dialog.current?.showModal(); }}>
            <Cover index={i}/>
          </button>
        )}
      </motion.div>
    </div>
    <dialog ref={dialog} className="ra-details" aria-labelledby="ra-story-title"
      onClick={e => { if (e.target === dialog.current) dialog.current?.close(); }}
      onKeyDown={e => {
        if (e.key === "ArrowRight") change(1);
        if (e.key === "ArrowLeft") change(-1);
      }}>
      <div className="ra-spread">
        <button className="ra-close" aria-label="Close book" onClick={() => dialog.current?.close()}><X/></button>
        <div className="ra-front" style={{backgroundColor:book.light}}>
          <motion.div key={index} initial={still ? false : { rotateY: -52, rotate: -12, scale: .7 }}
            animate={{ rotateY: 0, rotate: -6, scale: 1 }} transition={{ duration: .44 }}>
            <Cover index={index}/>
          </motion.div>
        </div>
        <div className="ra-story">
          <div aria-live="polite" aria-atomic="true">
            <span className="ra-label"><BookOpen size={18}/> {chapter.skill}</span>
            <h3 id="ra-story-title">Book {index+1}: {chapter.title}</h3>
            <p>{book.story.join(" ")}</p>
            <div className="ra-examples">{chapter.words.slice(0,4).map(word => <strong key={word}>{word}</strong>)}</div>
          </div>
          <div className="ra-controls">
            <button aria-label="Previous book" onClick={()=>change(-1)}><ArrowLeft/></button>
            <span>{index+1} of {count}</span>
            <button aria-label="Next book" onClick={()=>change(1)}><ArrowRight/></button>
          </div>
        </div>
      </div>
    </dialog>
  </section>;
}

export function StickerSpread({ root, still }: SceneProps) {
  const scene = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ container: root, target: scene, offset: ["start end","end start"] });
  const spread = useTransform(scrollYProgress, [.05, .31, .65, 1], [.74, 1, 1, 1.35]);
  const spin = useTransform(scrollYProgress, [.1,.55,1], [-32,0,24]);
  return <section ref={scene} className="ra-rewards" id="rewards">
    <motion.div className="ra-scrapbook" aria-hidden="true"
      style={{ "--spread": still ? 1 : spread, "--spin": still ? 0 : spin } as MotionStyle}>
      {BOOK_STICKER_DESIGNS.map(([first, last], i) =>
        <div key={last} className="ra-sticker" style={{ "--tilt": (i%3-1)*14, "--dir": i%2 ? -1 : 1 } as CSSProperties}>
          <RewardStickerArt design={i%2 ? last : first}/>
        </div>
      )}
    </motion.div>
    <div className="ra-reward-copy">
      <span className="ra-label">The sticker album</span>
      <h2>Little wins worth keeping.</h2>
      <p>Every sticker has a story. Children collect them as they practice and can open their album to remember how they earned each one.</p>
    </div>
  </section>;
}
