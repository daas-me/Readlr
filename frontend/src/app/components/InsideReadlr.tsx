import { useRef, useState, type CSSProperties } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionStyle } from "motion/react";
import {
  ArrowLeft, ArrowRight, AudioLines, BookOpen, Check, Database, MessageCircle,
  Mic, Monitor, RotateCcw, Server, Sparkles, Star, Sticker, Volume2,
} from "lucide-react";
import { defaultMiloAppearance } from "../../hooks/miloAppearance";
import { useSample } from "./AboutActivities";
import type { SceneProps } from "./AboutShowcase";
import { CharacterCompanion } from "./CharacterCompanion";
import { RewardStickerArt } from "./RewardStickerArt";

const cycle = [
  { label: "Story prompt", icon: BookOpen, title: "A lantern needs a light.",
    copy: "The lanterns in Book 2 have gone dark. Milo needs a reader to bring them back to life, one word at a time." },
  { label: "Milo’s model", icon: Volume2, title: "Listen to Milo.",
    copy: "Milo says “sit” and draws attention to the short i in the middle. The reader can replay the model." },
  { label: "Spoken attempt", icon: Mic, title: "The reader says “sit.”",
    copy: "The child taps the microphone and says the word aloud. Readlr checks whether it recognizes the target word." },
  { label: "Feedback", icon: MessageCircle, title: "A match lights the lantern.",
    copy: "If the word sounds different or the response is unclear, the reader can listen again and retry." },
  { label: "Rewards & progress", icon: Sticker, title: "A sticker for the journey.",
    copy: "Finishing Lantern Lane, including its final checkpoint, earns the Vowel Listener sticker." },
  { label: "Next challenge", icon: ArrowRight, title: "On to the Word Market.",
    copy: "In Book 3, the labels have blown away. Readers use the sounds they know to build words like pen and map." },
];

// The six sections of the track meet at the centers of the surrounding controls.
const arcs = [
  "M250 60 H750", "M750 60 Q900 60 900 250", "M900 250 Q900 440 750 440",
  "M750 440 H250", "M250 440 Q100 440 100 250", "M100 250 Q100 60 250 60",
];

function Moment({ index, still }: { index: number; still: boolean }) {
  const { play, playing, player } = useSample();
  if (index === 1) return <>
    <div className="ra-speaker">
      <CharacterCompanion state={playing ? "speaking" : "encouraging"} gesture="point"
        appearance={defaultMiloAppearance} reducedMotion={still}/>
      <button onClick={()=>play("listen-to-the-middle-of-sit")} aria-label="Hear Milo model sit">
        <Volume2/> <span>s<b>i</b>t</span>
      </button>
    </div>
    {player}
  </>;
  if (index === 2) return <div className="ra-utterance" aria-hidden="true">
    <Mic size={38}/>
    <div>{[20,38,62,36,85,100,68,40,65,45,24].map((h,i)=>
      <i key={i} style={{height:h+"%",animationDelay:-i*.11+"s"}}/>)}</div>
    <strong>sit</strong>
  </div>;
  return <div className={"ra-token ra-token-"+index} aria-hidden="true">
    <RewardStickerArt design={index === 5 ? "market" : "lantern"} finish={index === 4 ? "sticker" : "object"}/>
    {index === 3 && <Check/>}
    {index === 4 && <><Star fill="#ffce49"/><Sparkles/></>}
  </div>;
}

function PracticeLoop({ root, still }: SceneProps) {
  const track = useRef<HTMLElement>(null);
  const [index,setIndex] = useState(0);
  const { scrollYProgress } = useScroll({ container: root, target: track, offset: ["start start","end end"] });
  const distance = useTransform(scrollYProgress,[0,.98],[0,cycle.length]);
  useMotionValueEvent(distance,"change",value=>{
    if (!still) setIndex(Math.min(cycle.length-1,Math.floor(value)));
  });
  function select(next: number) {
    const page = root.current;
    const section = track.current;
    if (!page || !section || still) return setIndex(next);
    const start = page.scrollTop + section.getBoundingClientRect().top;
    const position = (next + .4) / cycle.length;
    page.scrollTo({ top:start + (section.offsetHeight - page.clientHeight)*position, behavior:"smooth" });
  }
  const current = cycle[index];
  const last = index === cycle.length-1;
  return <section ref={track} className="ra-loop" id="inside" aria-labelledby="ra-cycle-heading">
    <div className="ra-pin">
      <span className="ra-label">Inside Readlr</span>
      <h2 id="ra-cycle-heading">How a word moves the story.</h2>
      <motion.div className="ra-orbit" style={{"--distance":still ? index : distance} as MotionStyle}>
        <svg aria-hidden="true" className="ra-orbit-line" viewBox="0 0 1000 500" preserveAspectRatio="none" fill="none">
          {arcs.map((d,i)=><g key={d} style={{"--arc":i} as CSSProperties}>
            <path d={d} stroke="#d5ccef" strokeWidth="4" strokeDasharray="3 10"/>
            <path d={d} pathLength="1" className="ra-ink"/>
          </g>)}
        </svg>
        <div className="ra-stations" role="group" aria-label="Phonics practice loop">
          {cycle.map(({label,icon:Icon},i)=><button key={label} aria-label={label} title={label} aria-pressed={i===index}
            data-past={i<index} onClick={()=>select(i)}>
            <span><Icon/></span><b>{label}</b>
          </button>)}
        </div>
        <div className="ra-moment">
          <motion.div key={index} className="ra-feature-art"
            initial={still ? false : {opacity:0,scale:.78,rotate:-5}} animate={{opacity:1,scale:1,rotate:0}}
            transition={{duration:.42,ease:[.18,.92,.3,1.2]}}>
            <Moment index={index} still={still}/>
          </motion.div>
          <div className="ra-explain" aria-live="polite" aria-atomic="true">
            <strong>{index+1} / {cycle.length} · {current.label}</strong>
            <h3>{current.title}</h3>
            <p>{current.copy}</p>
          </div>
        </div>
      </motion.div>
      <div className="ra-turn">
        <button disabled={index===0} aria-label="Previous practice step" onClick={()=>select(index-1)}><ArrowLeft/></button>
        <button onClick={()=>select(last ? 0 : index+1)}>
          {last ? <>Replay loop <RotateCcw size={17}/></> : <>Next step <ArrowRight size={17}/></>}
        </button>
      </div>
    </div>
  </section>;
}

const systems = [
  { title:"React.js", icon:Monitor, label:"Browser", copy:"Captures the spoken word and shows the child feedback." },
  { title:"Node.js", icon:Server, label:"Server", copy:"Sends the audio for transcription and checks the returned word against “sit.”" },
  { title:"Whisper large-v3", icon:AudioLines, label:"Speech recognition", copy:"Running on Groq, Whisper turns speech into text." },
  { title:"PostgreSQL", icon:Database, label:"Saved progress", copy:"Stores attempts and progress on Supabase." },
];

const routes = [
  { line:"M155 176 H480", label:"Audio →", x:315, y:157 },
  { line:"M480 176 C636 176 610 60 835 60", label:"Audio ↗", x:612, y:80 },
  { line:"M835 91 C623 91 670 206 480 206", label:"← Transcript", x:666, y:210 },
  { line:"M480 206 C668 206 653 300 835 300", label:"Progress ↘", x:630, y:294 },
  { line:"M480 211 H155", label:"← Feedback", x:315, y:242 },
];

function SpeechDiagram({ root, still }: SceneProps) {
  const scene = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ container:root,target:scene,offset:["start end","center center"] });
  const travel = useTransform(scrollYProgress,[.15,1],[0,routes.length]);
  return <section id="engine" ref={scene} className="ra-engine" aria-labelledby="ra-engine-heading">
    <span className="ra-label">The technology behind Readlr</span>
    <h2 id="ra-engine-heading">From a voice to a word.</h2>
    <motion.div className="ra-network" style={{"--distance":still ? routes.length : travel} as MotionStyle}>
      <svg className="ra-wiring" aria-hidden="true" viewBox="0 0 1000 440" preserveAspectRatio="none">
        {routes.map(({line,label,x,y},i)=><g key={line} style={{"--arc":i} as CSSProperties}>
          <path d={line} stroke="#454163" fill="none"/>
          <path className="ra-ink" d={line} fill="none" pathLength="1"/>
          <path className="ra-packet" d={line} fill="none" pathLength="1"/>
          <text x={x} y={y} textAnchor="middle">{label}</text>
        </g>)}
      </svg>
      {systems.map(({title,icon:Icon,label,copy},i)=>
        <motion.div key={title} className={"ra-system ra-system-"+i}
          initial={still?false:{opacity:0,y:24}} whileInView={{opacity:1,y:0}} viewport={{root,once:true,amount:.25}}
          transition={{duration:still?0:.5,delay:still?0:i*.09}}>
          <div><Icon size={38} strokeWidth={1.7}/></div>
          <span>{label}</span>
          <h3>{title}</h3>
          <p>{copy}</p>
        </motion.div>
      )}
    </motion.div>
    <p className="ra-boundary">Readlr checks for a whole word. It doesn’t grade the pronunciation of each sound.</p>
  </section>;
}

export function InsideReadlr(props: SceneProps) {
  return <><PracticeLoop {...props}/><SpeechDiagram {...props}/></>;
}
