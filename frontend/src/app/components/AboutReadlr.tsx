import { useEffect, useRef, useState } from "react";
import { motion, MotionConfig, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight, ArrowLeft, ArrowDown, ArrowUp, Check, Volume2, Star, Sparkles, Menu, X, Plus, Shuffle } from "lucide-react";
import { CharacterCompanion } from "./CharacterCompanion";
import { LearnerBrand } from "./LearnerBrand";
import { LandmarkArt } from "./AdventureArt";
import { BookTrail, StickerSpread, WordStudio, type SceneProps } from "./AboutShowcase";
import { LanternLane, SoundLibrary, TourPreview, useSample } from "./AboutActivities";
import { InsideReadlr } from "./InsideReadlr";
import { defaultMiloAppearance, miloFur, miloScarves } from "../../hooks/miloAppearance";
import "./aboutReadlr.css";
import "./insideReadlr.css";

const sections = [
  ["practice", "How it works"], ["books", "Storybooks"], ["lantern", "Try a game"],
  ["inside", "Inside Readlr"], ["milo", "Meet Milo"], ["families", "For families"],
];

const parentSection: Record<string, string> = {
  sounds: "practice", engine: "inside", tour: "milo", trail: "milo", rewards: "milo", finale: "families",
};

function useCurrentScene(root: SceneProps["root"]) {
  const [scene, setScene] = useState("opening");
  useEffect(() => {
    const page = root.current;
    if (!page) return;
    // Track a narrow band below the sticky menu, even during long pinned scenes.
    let observer: IntersectionObserver | undefined;
    const resize = new ResizeObserver(() => {
      observer?.disconnect();
      const top = Math.round(page.clientHeight / 3);
      const bottom = page.clientHeight - top - 1;
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) setScene(entry.target.id);
        }
      }, {root: page, rootMargin: `-${top}px 0px -${bottom}px 0px`});
      page.querySelectorAll("main > section").forEach(section => observer?.observe(section));
    });
    resize.observe(page);
    return () => {
      resize.disconnect();
      observer?.disconnect();
    };
  }, [root]);
  return scene;
}

function MeetMilo({root, still}: SceneProps) {
  const scene=useRef<HTMLElement>(null);
  const {scrollYProgress}=useScroll({container:root,target:scene,offset:["start end","center center"]});
  const tilt=useTransform(scrollYProgress,[0,1],[-20,0]);
  const size=useTransform(scrollYProgress,[0,.85,1],[.5,1.06,1]);
  const [look,setLook] = useState(defaultMiloAppearance);
  const {play,player,playing}=useSample();
  function shuffle() {
    const pick = <T extends string>(palette: Record<T, unknown>, current: T) => {
      const colors = (Object.keys(palette) as T[]).filter(color => color !== current);
      return colors[Math.floor(Math.random()*colors.length)];
    };
    setLook({milo_fur:pick(miloFur, look.milo_fur), milo_scarf:pick(miloScarves,look.milo_scarf)});
  }
  function swatches(field: keyof typeof look, label: string) {
    const colors = field === "milo_fur" ? miloFur : miloScarves;
    return <fieldset><legend>{label}</legend><div className="ra-colors">
      {Object.entries(colors).map(([key,color])=>
        <button key={key} title={color.label} aria-label={color.label} aria-pressed={look[field]===key}
          style={{background:color.swatch}} onClick={()=>setLook({...look,[field]:key})}>
          {look[field]===key && <Check strokeWidth={3} size={19}/>}
        </button>)}
    </div></fieldset>;
  }
  return <>
  <section id="milo" ref={scene} className="ra-milo">
    <div className="ra-inner ra-pair">
      <div>
        <span className="ra-label">Your reading companion</span>
        <h2>Meet Milo.</h2>
        <p>From the first sound to the final checkpoint, Milo is there to guide each reader. Children can even pick his colors and give him a favorite scarf.</p>
        {swatches("milo_fur","Milo’s color")}
        {swatches("milo_scarf","Scarf color")}
      </div>
      <div className="ra-preview">
        <motion.div className="ra-buddy" style={{ rotate: still ? 0 : tilt, scale: still ? 1 : size }}>
          <CharacterCompanion state={playing?"speaking":"idle"} gesture="wave" appearance={look} reducedMotion={still}/>
          <Sparkles/><Star fill="#ffce49"/><Sparkles/>
        </motion.div>
        <div className="ra-voice">
          <button className="ra-secondary" onClick={()=>play("apple")}><Volume2 size={20}/> Hear Milo say “apple”</button>
          <button className="ra-secondary" onClick={shuffle} title="Surprise me" aria-label="Surprise me with new colors"><Shuffle size={20}/></button>
        </div>
        {player}
      </div>
    </div>
  </section>
  <TourPreview root={root} still={still} look={look}/>
  </>;
}

const stops = [
  ["camp", "Learning Camp", "Children can return to camp to practice a tricky sound before heading back to the story."],
  ["gate", "A checkpoint", "A final challenge gives readers a chance to use the words they practiced on their own."],
  ["progress", "A place to return", "Saved progress lets children come back to their reading trail and see how far they’ve come."],
];

function Trail({ root, still }: SceneProps) {
  const scene=useRef<HTMLElement>(null);
  const {scrollYProgress}=useScroll({container:root,target:scene,offset:["start end","center center"]});
  return <section id="trail" className="ra-trail ra-inner" ref={scene}>
    <span className="ra-label">The reading trail</span>
    <h2>Room to go at their own pace.</h2>
    <div className="ra-row">
      <svg className="ra-track" viewBox="0 0 800 110" fill="none" preserveAspectRatio="none" aria-hidden="true">
        <motion.path d="M0 66 Q100 -12 200 66 T400 66 T600 66 T800 66" stroke="#f8cf7c" strokeWidth="13" style={{pathLength:still?1:scrollYProgress}}/>
        <path d="M0 66 Q100 -12 200 66 T400 66 T600 66 T800 66" stroke="white" strokeWidth="4" strokeDasharray="8 12"/>
      </svg>
      {stops.map(([kind,title,copy],i)=><motion.div key={kind}
        initial={still?false:{opacity:0,y:45}} whileInView={{opacity:1,y:0}}
        viewport={{root,once:true,amount:.15}} transition={{delay:still?0:i*.16,duration:still?0:.55}}>
        <LandmarkArt kind={kind}/><h3>{title}</h3><p>{copy}</p>
      </motion.div>)}
    </div>
  </section>;
}

const questions = [
  ["Who is Readlr for?", "Readlr gives Grade 1 learners extra English phonics practice alongside classroom reading. Children can revisit sounds, build short words, and read aloud with Milo."],
  ["What do we need to get started?", "Open Readlr in a browser on a computer, tablet, or phone with internet access. Speakers or headphones let your child hear the words. A microphone enables spoken practice."],
  ["What does Readlr listen for?", "In speaking activities, Readlr checks whether it recognizes the target word. It doesn’t grade each individual sound. Children can replay the model and try again."],
  ["Can my child practice without a microphone?", "Yes. Children can listen, match pictures and build words without speaking. Where a microphone-free practice option is available, they can use it instead of recording."],
  ["How can I help at home?", "Start Book 1 together and let your child take the controls. Try saying a word slowly, then blending it together. Next time, sign in with the same account to continue the trail."],
];

function Families() {
  return <section className="ra-inner ra-family" id="families">
    <div>
      <span className="ra-label">For families</span>
      <h2>Before you begin.</h2>
      <LandmarkArt kind="storybook"/>
    </div>
    <div>
      {questions.map(([question,answer])=><details key={question}>
        <summary>{question}<Plus size={22}/></summary><p>{answer}</p>
      </details>)}
    </div>
  </section>;
}

interface Props { onHome:()=>void; onGetStarted:()=>void; onSignIn:()=>void }

export default function AboutReadlr({onHome,onGetStarted,onSignIn}:Props) {
  const root=useRef<HTMLDivElement>(null);
  const hero=useRef<HTMLElement>(null);
  const currentScene=useCurrentScene(root);
  const currentLink=parentSection[currentScene] ?? currentScene;
  const still=!!useReducedMotion();
  const [menu, setMenu] = useState(false);
  const [short,setShort]=useState(()=>window.matchMedia("(max-height: 640px)").matches);
  useEffect(()=>{
    const query=window.matchMedia("(max-height: 640px)");
    const resize=()=>setShort(query.matches);
    query.addEventListener("change",resize);
    return ()=>query.removeEventListener("change",resize);
  },[]);
  const {scrollYProgress}=useScroll({container:root});
  const {scrollYProgress:scene}=useScroll({container:root,target:hero,offset:["start start","end start"]});
  const drift=useTransform(scene,[0,1],["0%","22%"]);
  const lift=useTransform(scene,[0,1],["0%","8%"]);
  useEffect(()=>{
    const previous=document.title;
    document.title="About Readlr | English phonics for Grade 1";
    return ()=>{document.title=previous};
  },[]);
  function jump(id:string) {
    setMenu(false);
    document.getElementById(id)?.scrollIntoView({behavior:still?"instant":"smooth",block:id==="books" && !short && !still ? "end":"start"});
  }
  const start=<button className="ra-primary" onClick={onGetStarted}>Get started <ArrowRight size={21}/></button>;
  return <MotionConfig reducedMotion="user"><div className="ra" data-scene={currentScene} ref={root} onKeyDown={e=>{if(e.key==="Escape") setMenu(false)}}>
    <header>
      <div className="ra-inner">
        <button className="ra-brand" onClick={onHome} aria-label="Readlr home">
          <LearnerBrand/>
        </button>
        <button className="ra-menu" aria-controls="ra-sections" aria-expanded={menu} aria-label={menu?"Close menu":"Open menu"} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>
        <nav id="ra-sections" data-open={menu} aria-label="About Readlr">
          {sections.map(([id,label])=><button key={id} aria-current={id===currentLink ? "location" : undefined}
            onClick={()=>jump(id)}>{label}</button>)}
        </nav>
        <button className="ra-login" onClick={onSignIn}>Sign in <ArrowRight size={17}/></button>
      </div>
      <motion.div className="ra-progress" style={{scaleX:scrollYProgress}}/>
    </header>
    <main onClick={()=>{if(menu) setMenu(false)}}>
      <section id="opening" className="ra-hero" ref={hero}>
        <motion.img className="ra-valley" src="/reading-valley.webp" fetchPriority="high" alt="" style={{y:still?0:drift}}/>
        {!still && <div className="ra-opening" aria-hidden="true">
          <LandmarkArt kind="storybook"/>
          {[0,1,2,3,4,5].map(i=><span key={i} style={{ rotate: (i*60+20)+"deg" }}><Star fill="currentColor"/></span>)}
        </div>}
        <div className="ra-inner">
          <div className="ra-copy">
            <h1 className="readlr-wordmark" aria-label="Readlr">{"Readlr".split("").map((letter,i)=>
              <span key={i} aria-hidden="true" style={{animationDelay:(.53 + i*.06)+"s"}}>{letter}</span>
            )}</h1>
            <h2>Every sound starts a story.</h2>
            <p>A playful English phonics adventure for Grade 1. Join Milo to discover sounds, build words and read aloud through ten illustrated books.</p>
            <div className="ra-actions">{start}<button className="ra-secondary" onClick={()=>jump("practice")}>Explore Readlr <ArrowDown size={18}/></button></div>
          </div>
          <motion.div className="ra-friends" style={{y:still?0:lift}}>
            <div className="ra-arrival">
              <CharacterCompanion reducedMotion={still} size={400} state="encouraging" gesture="wave" appearance={defaultMiloAppearance}/>
            </div>
            <div aria-hidden="true"><i>a</i><i>b</i><i>c</i><Sparkles/><Star fill="#ffcf45"/></div>
          </motion.div>
        </div>
      </section>
      <WordStudio root={root} still={still||short}/>
      <SoundLibrary root={root} still={still}/>
      <BookTrail root={root} still={still||short}/>
      <LanternLane root={root} still={still}/>
      <InsideReadlr root={root} still={still||short}/>
      <MeetMilo root={root} still={still||short}/>
      <Trail root={root} still={still}/>
      <StickerSpread root={root} still={still}/>
      <Families/>
      <section id="finale" className="ra-end">
        <motion.img src="/reading-kingdom.webp" alt="" loading="lazy" initial={still?false:{scale:1.16}}
          whileInView={{scale:1}} viewport={{root,amount:.15}} transition={{duration:1.3}}/>
        <div className="ra-inner">
          <h2>Ready for the first page?</h2>
          <p>Join Milo at the First Gate.</p>
          {start}
        </div>
      </section>
    </main>
    <footer className="ra-inner"><button onClick={onHome}><ArrowLeft size={18}/> Readlr home</button>
      <button onClick={()=>root.current?.scrollTo({top:0,behavior:still?"instant":"smooth"})}>Back to top <ArrowUp size={18}/></button></footer>
  </div></MotionConfig>;
}
