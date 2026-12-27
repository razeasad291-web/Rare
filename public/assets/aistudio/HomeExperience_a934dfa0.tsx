'use client';

import { useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Float, MeshDistortMaterial, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';

function Orb() {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame((state, delta) => {
    if (!mesh.current) return;
    mesh.current.rotation.x += delta * 0.12;
    mesh.current.rotation.y += delta * 0.18;
    mesh.current.position.y = Math.sin(state.clock.elapsedTime * 0.65) * 0.12;
  });
  return <Float speed={1.2} rotationIntensity={0.22} floatIntensity={0.35}>
    <mesh ref={mesh} scale={1.65}>
      <icosahedronGeometry args={[1, 5]} />
      <MeshDistortMaterial color="#bfc1c4" roughness={0.16} metalness={0.92} distort={0.28} speed={1.5} />
    </mesh>
  </Float>;
}

const projects = [
  { no: '01', name: 'FORM / FUNCTION', type: 'DIGITAL COMMERCE · EXPERIENCE', tag: 'A new standard for product desire', shape: 'shape-one' },
  { no: '02', name: 'OBJECTS OF NOTE', type: 'IDENTITY · ART DIRECTION', tag: 'Building a world around a point of view', shape: 'shape-two' },
  { no: '03', name: 'NEXT / NOW', type: 'STRATEGY · DIGITAL PRODUCT', tag: 'Turning complexity into clarity', shape: 'shape-three' },
];

export default function HomeExperience() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from('.hero-copy > *', { y: 48, opacity: 0, duration: 1.05, stagger: 0.12, ease: 'power4.out', delay: 0.25 });
      gsap.to('.hero-object', { yPercent: 22, scale: 0.82, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 } });
      gsap.utils.toArray<HTMLElement>('.reveal').forEach((el) => {
        gsap.fromTo(el, { y: 44, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
      });
      gsap.to('.manifesto-word', { xPercent: -12, ease: 'none', scrollTrigger: { trigger: '.manifesto', start: 'top bottom', end: 'bottom top', scrub: 1 } });
    }, root);
    return () => ctx.revert();
  }, []);

  return <main ref={root}>
    <div className="topbar"><a className="wordmark" href="#top">RARE BUILD<span>®</span></a><span className="top-note">INDEPENDENT CREATIVE TECHNOLOGY STUDIO</span><a className="menu-link" href="#contact">LET’S TALK <span>↗</span></a></div>

    <section className="hero" id="top">
      <div className="hero-grid" />
      <div className="hero-object" aria-hidden="true"><Canvas camera={{ position: [0, 0, 5.4], fov: 42 }} dpr={[1, 1.6]}><ambientLight intensity={0.65} /><directionalLight position={[4, 5, 5]} intensity={3.2} /><pointLight position={[-4, -2, 1]} intensity={2} color="#ffffff" /><Orb /><Environment preset="studio" /><OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.45} /></Canvas></div>
      <div className="hero-copy">
        <p className="eyebrow"><span className="live-dot" /> DESIGNING WHAT COMES NEXT — INDIA / EVERYWHERE</p>
        <h1>MAKE THE<br /><span className="outline">ORDINARY</span><br />IMPOSSIBLE<br />TO IGNORE<span className="period">.</span></h1>
        <div className="hero-bottom"><p>We build distinctive brands, digital products<br />and experiences for businesses moving forward.</p><a className="circle-link" href="#work" aria-label="Explore selected work">↓</a></div>
      </div>
      <div className="hero-index">RB—001 <span>SCROLL TO EXPLORE</span></div>
    </section>

    <section className="intro section-pad">
      <p className="eyebrow reveal">01 / A DIFFERENT KIND OF PARTNER</p>
      <div className="intro-layout"><h2 className="reveal">Good businesses<br />deserve <em>unforgettable</em><br />experiences.</h2><div className="intro-aside reveal"><p>Rare Build brings strategy, design and technology together to turn ambitious ideas into meaningful business outcomes.</p><a className="text-link" href="#about">GET TO KNOW US <span>↗</span></a></div></div>
    </section>

    <section className="work section-pad" id="work">
      <div className="section-heading reveal"><div><p className="eyebrow">02 / SELECTED WORK</p><h2>Proof in the<br /><em>making.</em></h2></div><p className="section-note">A selection of worlds<br />we’ve helped bring to life.</p></div>
      <div className="project-list">{projects.map((p) => <article className="project reveal" key={p.no}><div className={`project-art ${p.shape}`}><div className="art-grid"/><div className="art-object"/><span className="art-index">RB / {p.no}</span><span className="art-mark">{p.no}</span></div><div className="project-meta"><div><p className="eyebrow">{p.type}</p><h3>{p.name}</h3><p className="project-tag">{p.tag}</p></div><span className="project-arrow">↗</span></div></article>)}</div>
      <p className="disclaimer">PROJECT TITLES AND VISUALS ARE PLACEHOLDERS — REPLACE WITH APPROVED CLIENT WORK BEFORE LAUNCH.</p>
    </section>

    <section className="manifesto"><p className="eyebrow">03 / WHAT WE BELIEVE</p><div className="manifesto-track"><p className="manifesto-word">DON’T JUST SHOW UP. <em>STAND OUT.</em> DON’T JUST SHOW UP. <em>STAND OUT.</em></p></div><p className="manifesto-foot">Distinctive by design. Effective by intention.</p></section>

    <section className="capabilities section-pad" id="capabilities"><div className="section-heading reveal"><div><p className="eyebrow">04 / WHAT WE DO</p><h2>One partner.<br /><em>More possibility.</em></h2></div><p className="section-note">From the first idea to<br />the final interaction.</p></div><div className="cap-list">{[['01','Brand strategy & identity','Positioning, naming, identity systems and art direction.'],['02','Websites & digital experiences','High-performance websites, commerce and immersive experiences.'],['03','Applications & software','Digital products, platforms and tools built around real needs.'],['04','Growth & conversion','Creative systems that turn attention into action.'],['05','Content & campaigns','Campaign concepts, visual storytelling and digital presence.']].map(([n,t,d])=><div className="cap-row reveal" key={n}><span>{n}</span><h3>{t}</h3><p>{d}</p><b>↗</b></div>)}</div></section>

    <section className="impact section-pad"><p className="eyebrow reveal">05 / BUILT FOR IMPACT</p><div className="impact-layout"><h2 className="reveal">Beautiful is<br />a beginning.<br /><em>Effective is<br />the point.</em></h2><div className="impact-copy reveal"><p>We believe creative work should do more than look different. It should make the business stronger — through clearer positioning, better experiences and measurable outcomes.</p><p className="small-note">We’ll publish verified client results and detailed case studies here. No invented numbers. No empty promises.</p><a className="text-link" href="#contact">BUILD SOMETHING THAT WORKS <span>↗</span></a></div></div></section>

    <section className="about section-pad" id="about"><div className="about-stamp">RB<br /><span>®</span></div><p className="eyebrow reveal">06 / THE STUDIO</p><div className="about-layout"><h2 className="reveal">Curiosity<br />with a point<br />of <em>view.</em></h2><div className="about-copy reveal"><p>Rare Build is an independent creative and technology studio for brands that refuse to blend in. We connect sharp thinking with considered design and capable technology — building the things that move businesses forward.</p><p>Small enough to care about the details. Ambitious enough to think beyond the expected.</p></div></div></section>

    <section className="contact section-pad" id="contact"><p className="eyebrow reveal">07 / HAVE A GOOD ONE IN MIND?</p><h2 className="reveal">Let’s make<br /><em>rare happen.</em></h2><a className="contact-button" href="mailto:hello@rarebuild.com">START A CONVERSATION <span>↗</span></a><div className="contact-orbit" aria-hidden="true" /></section>

    <footer><a className="wordmark" href="#top">RARE BUILD<span>®</span></a><span>INDEPENDENT BY NATURE. DISTINCTIVE BY DESIGN.</span><a href="#top">BACK TO TOP ↑</a><small>© {new Date().getFullYear()} RARE BUILD. ALL RIGHTS RESERVED.</small></footer>
    <motion.div className="side-label" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }}>RB® — MAKE IT RARE</motion.div>
  </main>;
}
