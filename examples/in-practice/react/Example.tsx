"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ReactLenis, useLenis } from "lenis/react";
import { initStories, showStoriesNotice, forgetStoriesSeen } from "@plusguard/stories";
import { initImage } from "@plusguard/image";
import { initLoadingProgress, startLoading } from "@plusguard/loading-progress";
import { initScrollbar } from "@plusguard/scrollbar";
import { initTargetFunctions } from "@plusguard/target-functions";
import "lenis/dist/lenis.css";
import "@plusguard/stories/index.css";
import "@plusguard/target-functions/index.css";
import "@plusguard/image/index.css";
import "@plusguard/skeleton/index.css";
import "@plusguard/loading-progress/index.css";
import "@plusguard/scrollbar/index.css";
// The page's font, SF Pro Text, inline in this file.
import "../../static/sf-pro.css";
import "../example.css";
// Demo only: the box at the top left. On a site, leave both out.
import { DemoWait, readWait } from "./DemoWait";
import "../demo.css";

/*
 * stories, in practice: the same page as examples/react, the way we would build
 * it on a site — with our other packages doing their part.
 *
 *   skeleton           grey avatars, posts and people until the server answers;
 *                      in the viewer, a story's shine until its file is there
 *   loading-progress   the line along the top until all of it is there
 *   image              every picture, the stories' too: AVIF or JPEG, as wide as
 *                      it is drawn
 *   target-functions   the "⋯" menu in the viewer
 *   scrollbar, Lenis   Plus Scroll: the page's scroll and its bar — what we
 *                      recommend; the page works the same without them
 *
 * On the skeleton every site of ours has: .pg-body > .pg-bodyUp +
 * .pg-bodyDown.
 *
 * Next (App Router). Mount once, high in the tree — the root layout:
 *
 *   <body>
 *       <LoadingLine />
 *       <PlusGuard />
 *       <SmoothScroll />
 *       <Bar />
 *       <div className="pg-body">…</div>
 *   </body>
 *
 * On Next, loading-progress wants to hear of a route change as well:
 * doneLoading(), in its README. early.js goes in the root layout's <head>, inline
 * (README, React): a link to a story covers the page before it is drawn.
 */
export function PlusGuard() {
    useEffect(() => {
        const stops = [initLoadingProgress(), initImage(), initScrollbar(), initTargetFunctions()];
        return () => stops.reverse().forEach((stop) => stop());
    }, []);
    return null;
}

/* Written "loading": it runs from the first paint, and fills once the page has
   loaded and nothing on it is aria-busy any more. */
export function LoadingLine() {
    return <div data-pg-loading-progress="" data-pg-loading-progress-state="loading" suppressHydrationWarning />;
}

/* Plus Scroll, recommended: Lenis and our own bar. Either works without the
   other, and there is nothing to hand over: the bar reads the real scroll, which
   Lenis moves. autoToggle stops Lenis while an open story holds the page. */
export function SmoothScroll() {
    return (
        <ReactLenis root options={{ autoRaf: true, autoToggle: true }}>
            <BarPress />
        </ReactLenis>
    );
}

/* The bar taken hold of: a glide still running stops there. */
function BarPress() {
    const lenis = useLenis();
    useEffect(() => {
        if (!lenis) return;
        const onPress = (e: PointerEvent) => {
            if ((e.target as Element).closest('[data-pg-scrollbar=""]')) lenis.scrollTo(lenis.scroll, { immediate: true });
        };
        addEventListener("pointerdown", onPress, true);
        return () => removeEventListener("pointerdown", onPress, true);
    }, [lenis]);
    return null;
}

/* The page's bar: the strip along the edge, the grip you hold, the thumb you
   see. Left out, the browser's own shows. */
export function Bar() {
    return (
        <div data-pg-scrollbar="">
            <div data-pg-scrollbar-grip="">
                <div data-pg-scrollbar-thumb="" />
            </div>
        </div>
    );
}

/* The server, played by a timer: on a site, a fetch. It takes as long as the box
   at the top left says. The line at the top runs meanwhile. */
function useServer(): boolean {
    const [ready, setReady] = useState(false);
    useEffect(() => {
        const done = startLoading();
        const timer = setTimeout(() => {
            setReady(true);
            done();
        }, readWait());
        return () => {
            clearTimeout(timer);
            done();
        };
    }, []);
    return ready;
}

/*
 * Given ready once the stories are on the page, not before: initStories() looks for
 * a shared story (#stories=mert/2) once, as it starts — and marks the rings seen
 * before in the same moment as they come, before they are drawn.
 */
export function Stories({ ready }: { ready: boolean }) {
    useLayoutEffect(() => (ready ? initStories() : undefined), [ready]);

    // What the viewer leaves to the site. A quick reaction: whose story,
    // which reaction. A site sends it — or sends a visitor not signed in to
    // sign in — then says so over the story:
    //
    //   const res = await fetch("/api/stories/reactions", { method: "POST", body: JSON.stringify({ user, story, reaction }) });
    //   if (res.status === 401) return void (location.href = "/sign-in");
    //   notice("Sent");
    //
    // A heart: the viewer fills it and says so — liked or not. A site keeps
    // it in its CMS; the next time, data-pg-stories-liked fills it.
    useEffect(() => {
        const onReaction = (e: Event) => (e as CustomEvent).detail.notice("Sent");
        const onLike = (e: Event) => {
            const { user, story, liked } = (e as CustomEvent).detail;
            console.log("like", user, story, liked);
        };
        document.addEventListener("pg-stories-reaction", onReaction);
        document.addEventListener("pg-stories-like", onLike);
        return () => {
            document.removeEventListener("pg-stories-reaction", onReaction);
            document.removeEventListener("pg-stories-like", onLike);
        };
    }, []);

    return null;
}

/* Every ring bright again, at once — the page left where it is. */
export function ForgetSeen() {
    return (
        <button type="button" onClick={forgetStoriesSeen}>
            Forget what was seen
        </button>
    );
}

/* Anywhere else — a reply sent from your own footer, say. */
export function sayReplySent() {
    showStoriesNotice("Sent");
}

/*
 * The data — from your CMS, say. Each story is a picture, a video, or any
 * HTML. time is shown as it is written; at, a moment (ISO), is counted on
 * from (now, 1m, …). duration (ms) overrides the default. music: a line
 * under the name, with its own sound if musicSrc. original + translation:
 * "See translation" under the name. liked: the heart filled.
 */
export type Story = {
    time?: string;
    at?: string;
    duration?: number;
    music?: string;
    musicSrc?: string;
    liked?: boolean;
    original?: string;
    translation?: string;
} & ({ image: string; alt: string; wide?: boolean } | { video: string } | { html: ReactNode });

export type Person = {
    id: string;
    name: string;
    avatar: string;
    verified?: boolean;
    joined: string;
    place: string;
    stories: Story[];
};

const M = "/media";

/* A picture's files, by width: a name here, each as AVIF and JPEG. */
const WIDTHS = { avatar: [80, 160], post: [480, 720, 1080], story: [400, 720], wide: [854, 1280] };

/*
 * Every picture on the page: AVIF where the browser takes it, JPEG where not, the
 * file as wide as it is drawn (sizes) — in a box that has its shape, with image's
 * grey until it is there. kind: which widths it comes in.
 */
export function Picture({
    name,
    kind = "avatar",
    sizes,
    width,
    height = width,
    alt = "",
    className = "pic",
    shine,
}: {
    name: string;
    kind?: keyof typeof WIDTHS;
    sizes: string;
    width: number;
    height?: number;
    alt?: string;
    className?: string;
    shine?: boolean; // skeleton's, until the file is there
}) {
    const widths = WIDTHS[kind];
    const files = (type: "avif" | "jpg") => widths.map((w) => `/images/${name}-${w}.${type} ${w}w`).join(", ");
    return (
        <span className={`${className} pg-imageGroup`} data-pg-image-frame="" data-pg-skeleton={shine ? "" : undefined}>
            <picture>
                <source type="image/avif" srcSet={files("avif")} sizes={sizes} />
                <img
                    data-pg-image=""
                    suppressHydrationWarning
                    loading={kind === "avatar" ? undefined : "lazy"}
                    src={`/images/${name}-${widths[1]}.jpg`}
                    srcSet={files("jpg")}
                    sizes={sizes}
                    width={width}
                    height={height}
                    alt={alt}
                />
            </picture>
        </span>
    );
}

/* A story's picture: the box fills the card, as wide as 9:16 of the screen. */
export function StoryPicture({ name, alt, wide }: { name: string; alt: string; wide?: boolean }) {
    return (
        <Picture
            className="story-picture"
            shine
            name={name}
            kind={wide ? "wide" : "story"}
            sizes={wide ? "178dvh" : "min(100vw, 56.25dvh)"}
            width={wide ? 1280 : 720}
            height={wide ? 720 : 1280}
            alt={alt}
        />
    );
}

export const PEOPLE: Person[] = [
    {
        id: "ada",
        name: "ada",
        avatar: "avatar-canoe",
        joined: "March 2018",
        place: "Türkiye",
        stories: [
            {
                image: "story-canoe",
                alt: "A canoe on a lake",
                time: "2h",
                music: "Chopin · Étude in A-flat major",
                musicSrc: `${M}/chopin-etude.m4a`,
                duration: 15000,
            },
            { image: "story-canyon", alt: "Canyon walls", time: "2h" },
            { image: "story-mist", alt: "Mountains in the mist", time: "1h" },
        ],
    },
    {
        id: "mert",
        name: "mert",
        avatar: "avatar-pug",
        joined: "August 2019",
        place: "Türkiye",
        stories: [
            { image: "story-puppy", alt: "A black puppy", time: "6h", music: "Original audio" },
            // Words in another language, and their translation: a CMS would
            // write the translation where the site's language differs.
            {
                time: "5h",
                original: "Bugün battaniyeden çıkmıyorum ❤️",
                translation: "Not leaving the blanket today ❤️",
                html: (
                    <div className="sticker-story">
                        <StoryPicture name="story-pug" alt="A dog in a blanket" />
                        <p className="sticker">Bugün battaniyeden çıkmıyorum ❤️</p>
                    </div>
                ),
            },
        ],
    },
    {
        id: "deniz",
        name: "deniz",
        avatar: "avatar-river",
        joined: "June 2020",
        place: "Norway",
        stories: [
            { image: "story-river", alt: "A river between rocks", time: "8h", liked: true, music: "North Echo · Fjord Lights" },
            {
                time: "7h",
                duration: 8000,
                html: (
                    <div className="card">
                        <h3>Any HTML is a story</h3>
                        <p>
                            This one stays eight seconds — <code>data-pg-stories-duration=&quot;8000&quot;</code> on it.
                        </p>
                        <a href="#">A link in a story →</a>
                    </div>
                ),
            },
        ],
    },
    {
        id: "plusguard",
        name: "plusguard",
        avatar: "avatar-plusguard",
        verified: true,
        joined: "January 2024",
        place: "Türkiye",
        stories: [
            {
                time: "now",
                duration: 9000,
                html: (
                    <div className="card">
                        <h3>stories</h3>
                        <ul>
                            <li>A bar per story, filling as it plays</li>
                            <li>Tap on, tap back, hold to pause</li>
                            <li>A cube between people</li>
                            <li>Videos, with sound on a tap</li>
                            <li>No dependencies</li>
                        </ul>
                    </div>
                ),
            },
            { time: "now", video: `${M}/bubbles.mp4` },
        ],
    },
    {
        id: "selin",
        name: "selin",
        avatar: "avatar-jellyfish",
        joined: "May 2017",
        place: "Portugal",
        stories: [
            { image: "story-jellyfish", alt: "A jellyfish", time: "12h" },
            // A landscape picture: cover crops it to the card.
            { image: "story-field", wide: true, alt: "A field under a cloudy sky", time: "11h" },
        ],
    },
];

const byId = (id: string) => PEOPLE.find((p) => p.id === id)!;

/* The page's icons — only its look. */
const ICONS = {
    heart: <path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.9 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.3 0 5.6 3.1 4.4 6.6-1.7 4.8-9.2 9.4-9.2 9.4z" />,
    logo: (
        <>
            <circle cx="12" cy="12" r="9.5" />
            <circle cx="12" cy="12" r="4.5" />
        </>
    ),
    home: <path d="M3 10.2 12 3l9 7.2V21h-6.5v-6h-5v6H3z" />,
    reels: (
        <>
            <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
            <path d="M10 8.8v6.4l5.2-3.2z" />
        </>
    ),
    send: <path d="M21.5 2.5 10.6 13.4M21.5 2.5 15 21l-4.4-7.6L3 9z" />,
    search: (
        <>
            <circle cx="10.5" cy="10.5" r="7" />
            <path d="m16 16 5.5 5.5" />
        </>
    ),
    plus: <path d="M12 4v16M4 12h16" />,
    menu: <path d="M3.5 6h17M3.5 12h17M3.5 18h17" />,
    grid: (
        <>
            <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
            <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
            <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
            <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
        </>
    ),
    comment: <path d="M20.7 16.6A9.3 9.3 0 1 0 17 20.3l4.2 1.2z" />,
    save: <path d="M19 21.5l-7-6.3-7 6.3V3h14z" />,
    dots: (
        <>
            <circle cx="5" cy="12" r="1.6" />
            <circle cx="12" cy="12" r="1.6" />
            <circle cx="19" cy="12" r="1.6" />
        </>
    ),
    dotsBig: (
        <>
            <circle cx="5.5" cy="12" r="2.3" />
            <circle cx="12" cy="12" r="2.3" />
            <circle cx="18.5" cy="12" r="2.3" />
        </>
    ),
};

function Icon({ name, solid }: { name: keyof typeof ICONS; solid?: boolean }) {
    return (
        <svg className={solid ? "icon solid" : "icon"} viewBox="0 0 24 24" aria-hidden="true">
            {ICONS[name]}
        </svg>
    );
}

/* Skeleton's disc in the photo's place, no band around it. */
function GreyRing() {
    return (
        <span className="ring" aria-hidden="true">
            <span className="pic" data-pg-skeleton="" />
        </span>
    );
}

/* A line of text to come: as tall as the text, width wide. */
function GreyText({ width, className, as: As = "span" }: { width: string; className?: string; as?: "span" | "strong" | "small" }) {
    return <As className={className} data-pg-skeleton="text" style={{ width }} />;
}

/*
 * The avatars: any button, anywhere, opens a person by id. The ring — a
 * band of colour, a gap, the photo on a grey disc that holds its place —
 * goes grey and thinner on data-pg-stories-seen="true". Its CSS is in the
 * README ("The avatars") and the static example.
 */
export function Avatars({ people }: { people?: Person[] }) {
    return (
        <div className="avatars" aria-busy={!people}>
            {/* Grey, until the server's answer. */}
            {!people &&
                [0, 1, 2, 3, 4].map((n) => (
                    <span key={n} className="avatar-grey" aria-hidden="true">
                        <GreyRing />
                        <span className="name" data-pg-skeleton="text" />
                    </span>
                ))}
            {people?.map((p) => (
                <button key={p.id} type="button" data-pg-stories-open={p.id} suppressHydrationWarning>
                    <span className="ring">
                        <Picture name={p.avatar} sizes="(min-width: 48rem) 74px, 56px" width={160} />
                    </span>
                    <span className="name">{p.name}</span>
                </button>
            ))}
        </div>
    );
}

/*
 * A post: its avatar is one more button that opens the person's stories.
 * Portrait, 4:5 — Instagram's tallest feed post (1080 × 1350); the grey
 * behind the picture holds its place while it loads.
 */
export function Post({
    person,
    image,
    time,
    likes,
    caption,
    comments,
}: {
    person: Person;
    image: string;
    time: string;
    likes: number;
    caption: string;
    comments: number;
}) {
    return (
        <article className="post">
            <div className="media">
                <Picture className="picture" name={image} kind="post" sizes="(min-width: 48rem) 29.25rem, 100vw" width={1080} height={1350} />
                <header>
                    <button type="button" data-pg-stories-open={person.id} aria-label={`${person.name}'s stories`} suppressHydrationWarning>
                        <span className="ring">
                            <Picture name={person.avatar} sizes="32px" width={80} />
                        </span>
                    </button>
                    <span className="who">
                        <span>
                            <strong>{person.name}</strong> • {time}
                        </span>
                        <small>Original audio</small>
                    </span>
                    <span className="more">
                        <Icon name="dots" solid />
                    </span>
                </header>
            </div>
            <div className="actions">
                <Icon name="heart" />
                <Icon name="comment" />
                <Icon name="send" />
                <Icon name="save" />
            </div>
            <div className="text">
                <strong>{likes} likes</strong>
                <p>
                    <strong>{person.name}</strong> {caption}
                </p>
                <span className="muted">View all {comments} comments</span>
                <span className="muted">Add a comment…</span>
            </div>
        </article>
    );
}

/* A post to come: the same boxes, grey. */
export function PostGrey() {
    return (
        <div className="post" aria-hidden="true">
            <div className="media">
                <div className="picture" data-pg-skeleton="" />
                <div className="head">
                    <GreyRing />
                    <span className="who">
                        <GreyText width="5rem" />
                        <GreyText as="small" width="5.5rem" />
                    </span>
                </div>
            </div>
            <div className="actions">
                <span className="icon" data-pg-skeleton="" />
                <span className="icon" data-pg-skeleton="" />
                <span className="icon" data-pg-skeleton="" />
                <span className="icon" data-pg-skeleton="" />
            </div>
            <div className="text">
                <GreyText width="4.5rem" />
                <GreyText width="90%" />
                <GreyText width="9rem" />
                <GreyText width="7rem" />
            </div>
        </div>
    );
}

/*
 * The stories themselves, written once and hidden. The viewer is built from
 * copies of them, on <body> — React's markup is never touched. Pictures
 * are loading="lazy" and videos preload="none": hidden, they load nothing;
 * the viewer loads each when its turn comes, plays a video and turns its
 * sound on with the speaker.
 *
 * end (data-pg-stories-end): after a person's last story — next (the
 * default; the last person closes it), close, or stay. duration
 * (data-pg-stories-duration): how long a picture stays, 5 s by default.
 * Here, or on one person. reactions: the quick reactions, shown while the
 * reply box is pressed into and empty; leave it out for none.
 *
 * Inside it, copied into every card: the logo in the viewer's corner on a
 * wide screen, the site's own "⋯" menu, and the site's own footer under
 * the card — {name} becomes the person's name, and data-pg-stories-for on
 * the card says whose it is.
 */
export function StorySources({
    people,
    end,
    duration,
    reactions = "😂 😮 😍 😢 👏 🔥 🎉 💯",
}: {
    people: Person[];
    end?: "next" | "close" | "stay";
    duration?: number;
    reactions?: string;
}) {
    // "now": the moment it was shared, as a CMS would write it — here, the
    // moment the page opened; on the client only, so the server's HTML and
    // the browser's agree.
    const [opened, setOpened] = useState<string>();
    useEffect(() => setOpened(new Date().toISOString()), []);

    return (
        <div data-pg-stories hidden data-pg-stories-reactions={reactions} data-pg-stories-end={end} data-pg-stories-duration={duration}>
            <span data-pg-stories-logo className="wordmark">
                stories
            </span>
            {/* target-functions opens and closes it, and writes aria-expanded;
                while that is "true", the story holds. Locking the page makes it a
                menu of its own: Escape closes it, focus goes in and comes back. */}
            <div data-pg-stories-more className="more">
                <button type="button" className="more-button" aria-label="More" aria-haspopup="menu" aria-expanded="false" data-pg-target-functions="toggle-storymenu">
                    <Icon name="dotsBig" solid />
                </button>
                <div className="more-menu" role="menu" data-pg-target="storymenu" data-pg-target-active="false" data-pg-target-scroll-lock="true">
                    <button type="button" role="menuitem" className="danger" data-pg-target-functions="close-storymenu" data-open="report">
                        Report
                    </button>
                    <button type="button" role="menuitem" data-pg-target-functions="close-storymenu" data-open="about">
                        About this account
                    </button>
                </div>
            </div>
            <form data-pg-stories-footer className="reply">
                <div className="reply-box">
                    <textarea rows={1} placeholder="Reply to {name}…" aria-label="Reply to {name}" />
                    <button type="submit" className="reply-send">
                        Send
                    </button>
                </div>
                <button type="button" className="reply-icon" aria-label="Like" data-pg-stories-like aria-pressed="false">
                    <Icon name="heart" />
                </button>
                <button type="button" className="reply-icon" aria-label="Share" data-pg-stories-share>
                    <Icon name="send" />
                </button>
            </form>
            {people.map((p) => (
                <div
                    key={p.id}
                    data-pg-stories-user={p.id}
                    data-pg-stories-verified={p.verified ? "" : undefined}
                    data-joined={p.joined}
                    data-place={p.place}
                    data-pg-stories-name={p.name}
                    data-pg-stories-avatar={`/images/${p.avatar}-160.jpg`}
                >
                    {p.stories.map((s, i) => (
                        <div
                            key={i}
                            data-pg-stories-item
                            data-pg-stories-time={s.time}
                            data-pg-stories-at={s.time === "now" ? (s.at ?? opened) : s.at}
                            data-pg-stories-duration={s.duration}
                            data-pg-stories-music={s.music}
                            data-pg-stories-music-src={s.musicSrc}
                            data-pg-stories-liked={s.liked ? "" : undefined}
                            data-pg-stories-original={s.original}
                            data-pg-stories-translation={s.translation}
                        >
                            {"image" in s && <StoryPicture name={s.image} alt={s.alt} wide={s.wide} />}
                            {"video" in s && (
                                <span className="story-picture pg-imageGroup" data-pg-skeleton="">
                                    <video src={s.video} muted playsInline preload="none" />
                                </span>
                            )}
                            {"html" in s && s.html}
                        </div>
                    ))}
                </div>
            ))}
        </div>
    );
}

/*
 * The site's part of every card, on the document — the viewer copies the
 * footer and the "⋯" under every card, so the listeners cannot be on them:
 *
 * - The reply box grows with its words; Enter sends, Shift + Enter a new
 *   line. Sending is the site's — here it only clears, and says "Sent".
 * - The "⋯" is target-functions': its button toggles the menu, an item closes
 *   it. What is left for the site: a press anywhere else, or the browser's Back,
 *   closes it — by pressing a button that says close-storymenu.
 * - The windows its items open: a <dialog>, above the viewer, in the browser's top
 *   layer — so not target-functions'. While one is open the "⋯" says it is still
 *   open, and the story holds.
 */
const REASONS = [
    "I just don't like it",
    "Bullying or unwanted contact",
    "Suicide, self-injury or eating disorders",
    "Violence, hate or exploitation",
    "Selling or promoting restricted items",
    "Nudity or sexual activity",
    "Scam, fraud or spam",
    "False information",
];

export function CardParts() {
    const sheet = useRef<HTMLDialogElement>(null);
    const closer = useRef<HTMLButtonElement>(null);
    const opener = useRef<HTMLElement | null>(null); // the "⋯" whose menu opened the window
    const [shown, setShown] = useState<{ kind: "report" | "about"; person: Person } | null>(null);

    useEffect(() => {
        const closeMenu = () => {
            if (document.querySelector('.more-menu[data-pg-target-active="true"]')) closer.current?.click();
        };

        const onInput = (e: Event) => {
            const box = (e.target as Element).closest?.(".reply textarea") as HTMLTextAreaElement | null;
            if (!box) return;
            box.style.height = "auto";
            box.style.height = `${box.scrollHeight}px`;
        };
        const onSubmit = (e: Event) => {
            const form = (e.target as Element).closest?.(".reply");
            if (!form) return;
            e.preventDefault();
            const box = form.querySelector("textarea")!;
            if (!box.value.trim()) return;
            box.value = "";
            box.style.height = "";
            box.blur();
            showStoriesNotice("Sent");
        };
        const onKey = (e: KeyboardEvent) => {
            const box = (e.target as Element).closest?.(".reply textarea") as HTMLTextAreaElement | null;
            if (!box || e.key !== "Enter" || e.shiftKey) return;
            e.preventDefault();
            box.form?.requestSubmit();
        };
        const onClick = (e: MouseEvent) => {
            const target = e.target as Element;
            if (!target.closest(".more, #close-storymenu")) closeMenu();
            const item = target.closest<HTMLElement>(".more-menu [data-open]");
            if (!item) return;
            const card = item.closest("[data-pg-stories-for]")!;
            opener.current = item.closest(".more")!.querySelector<HTMLElement>(".more-button")!;
            opener.current.setAttribute("aria-expanded", "true");
            setShown({ kind: item.dataset.open as "report" | "about", person: byId(card.getAttribute("data-pg-stories-for")!) });
        };
        document.addEventListener("input", onInput);
        document.addEventListener("submit", onSubmit);
        document.addEventListener("keydown", onKey);
        // A story's video is there, or will not come: its box stops shining. (A
        // picture's is CSS alone: image marks the picture.) The box is the viewer's
        // copy, so React has no say in it.
        const onVideo = (e: Event) => {
            const video = e.target;
            if (video instanceof HTMLVideoElement && video.matches(".story-picture > video"))
                video.parentElement!.removeAttribute("data-pg-skeleton");
        };
        document.addEventListener("loadeddata", onVideo, true);
        document.addEventListener("error", onVideo, true);
        document.addEventListener("click", onClick);
        addEventListener("popstate", closeMenu);
        return () => {
            document.removeEventListener("input", onInput);
            document.removeEventListener("submit", onSubmit);
            document.removeEventListener("keydown", onKey);
            document.removeEventListener("click", onClick);
            removeEventListener("popstate", closeMenu);
            document.removeEventListener("loadeddata", onVideo, true);
            document.removeEventListener("error", onVideo, true);
        };
    }, []);

    // The window opens once its content is there.
    useEffect(() => {
        if (shown && !sheet.current?.open) sheet.current?.showModal();
    }, [shown]);

    const onClose = () => {
        opener.current?.setAttribute("aria-expanded", "false");
        opener.current = null;
        setShown(null);
    };

    return (
        <>
            {/* Pressed from the script: a press beside the "⋯" menu closes it. */}
            <button ref={closer} type="button" id="close-storymenu" data-pg-target-functions="close-storymenu" hidden />
            <dialog
                ref={sheet}
                className="sheet"
                data-lenis-prevent="" // its own scroll, not Lenis's
                onClose={onClose}
                onClick={(e) => {
                    if (e.target === sheet.current) sheet.current.close();
                }}
            >
                {shown?.kind === "report" && (
                    <>
                        <header>
                            <button type="button" aria-label="Close" onClick={() => sheet.current?.close()}>
                                ✕
                            </button>
                            <span>Report</span>
                            <span />
                        </header>
                        <h3>Why are you reporting this story?</h3>
                        <ul>
                            {REASONS.map((r) => (
                                <li key={r}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            sheet.current?.close();
                                            showStoriesNotice("Thanks for letting us know");
                                        }}
                                    >
                                        {r}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
                {shown?.kind === "about" && (
                    <>
                        <header>
                            <span />
                            <span>About this account</span>
                            <span />
                        </header>
                        <div className="about">
                            <Picture name={shown.person.avatar} sizes="88px" width={160} />
                            <strong>{shown.person.name}</strong>
                            <p>To help keep the community real, the site shows information about the accounts here.</p>
                            <dl>
                                <div>
                                    <dt>Date joined</dt>
                                    <dd>{shown.person.joined}</dd>
                                </div>
                                <div>
                                    <dt>Account based in</dt>
                                    <dd>{shown.person.place}</dd>
                                </div>
                            </dl>
                        </div>
                        <footer>
                            <button type="button" onClick={() => sheet.current?.close()}>
                                Close
                            </button>
                        </footer>
                    </>
                )}
            </dialog>
        </>
    );
}

/* ---------------------------------------------------------------------
 * The example page, as the static one: a feed laid out as a social feed
 * is — only the look; nothing here works but the stories. Phone: a bar on
 * top, a bar of icons below. From 48rem a rail on the left; from 64rem a
 * column on the right. The switches are links to this page with one value
 * changed, read once the page is on screen.
 * ------------------------------------------------------------------- */

function useQuery(): URLSearchParams {
    const [query, setQuery] = useState(() => new URLSearchParams());
    useEffect(() => setQuery(new URLSearchParams(location.search)), []);
    return query;
}

function Switch({ query, q, v, children }: { query: URLSearchParams; q: string; v: string; children: string }) {
    const next = new URLSearchParams(query);
    if (v) next.set(q, v);
    else next.delete(q);
    return (
        <a href={`?${next}`} aria-current={(query.get(q) ?? "") === v ? "true" : undefined}>
            {children}
        </a>
    );
}

/* The layout: example.css says it, by screen — here, one for every screen. */
function Layout({ layout }: { layout: string | null }) {
    useEffect(() => {
        if (!layout) return;
        document.documentElement.style.setProperty("--pg-stories-layout", layout);
        return () => {
            document.documentElement.style.removeProperty("--pg-stories-layout");
        };
    }, [layout]);
    return null;
}

/* Behind a story: a stylesheet's say too — dark, unless light-blur is asked for. */
function Theme({ theme }: { theme: string | null }) {
    useEffect(() => {
        if (!theme) return;
        document.documentElement.style.setProperty("--pg-stories-theme", theme);
        return () => {
            document.documentElement.style.removeProperty("--pg-stories-theme");
        };
    }, [theme]);
    return null;
}

const SUGGESTED = [
    ["avatar-kerem", "kerem", "Followed by ada"],
    ["avatar-field", "atlas.studio", "Suggested for you"],
    ["avatar-lale", "lale", "Followed by selin"],
    ["avatar-mavi-cafe", "mavi.cafe", "Suggested for you"],
    ["avatar-yusuf", "yusuf", "Followed by deniz"],
];

export default function InPractice() {
    const query = useQuery();
    const ready = useServer();
    const withLenis = query.get("lenis") !== "0";
    const withBar = query.get("bar") !== "0";
    const end = query.get("e");
    const duration = Number(query.get("d")) || undefined;
    const me = byId("plusguard");

    return (
        <>
            {/* Demo only: how long the made-up server takes. */}
            <DemoWait />
            <LoadingLine />
            <PlusGuard />
            {withLenis && <SmoothScroll />}
            {withBar && <Bar />}
            <Stories ready={ready} />
            <CardParts />
            <Layout layout={query.get("l")} />
            <Theme theme={query.get("t")} />

            <nav className="rail" aria-label="Menu">
                <span className="logo wide">
                    <Icon name="logo" />
                </span>
                <span>
                    <Icon name="home" solid />
                </span>
                <span>
                    <Icon name="reels" />
                </span>
                <span>
                    <Icon name="send" />
                </span>
                <span>
                    <Icon name="search" />
                </span>
                <span className="wide">
                    <Icon name="heart" />
                </span>
                <span className="wide">
                    <Icon name="plus" />
                </span>
                <span className="me">
                    <Picture name={me.avatar} sizes="24px" width={64} />
                </span>
                <span className="wide push">
                    <Icon name="menu" />
                </span>
                <span className="wide">
                    <Icon name="grid" />
                </span>
            </nav>

            {/* The skeleton: the page in .pg-bodyUp, the footer in .pg-bodyDown. What
                is fixed over the page stands outside it. */}
            <div className="pg-body">
                <div className="pg-bodyUp">
                    <header className="topbar">
                        <span className="wordmark">stories</span>
                        <Icon name="heart" />
                    </header>

                    <div className="page">
                        <main className="feed">
                            <SchemeSwitch />
                            <div className="tabs">
                                <span>For you</span>
                                <span>Following</span>
                            </div>
                            <Avatars people={ready ? PEOPLE : undefined} />
                            <div aria-busy={!ready}>
                                {ready ? (
                                    <>
                                        <Post person={byId("ada")} image="post-ada" time="2h" likes={128} caption="A lake at dawn — the stories have the rest." comments={12} />
                                        <Post person={byId("deniz")} image="post-deniz" time="5h" likes={86} caption="Two of us, one walk." comments={4} />
                                        <Post person={byId("selin")} image="post-selin" time="1d" likes={214} caption="Morning light, and nothing else." comments={23} />
                                    </>
                                ) : (
                                    [0, 1, 2].map((n) => <PostGrey key={n} />)
                                )}
                            </div>
                        </main>

                        <aside className="side">
                            <div className="person" aria-busy={!ready}>
                                {ready ? (
                                    <>
                                        <button type="button" data-pg-stories-open={me.id} aria-label={`${me.name}'s stories`} suppressHydrationWarning>
                                            <span className="ring">
                                                <Picture name={me.avatar} sizes="36px" width={88} />
                                            </span>
                                        </button>
                                        <div>
                                            <strong>plusguard</strong>
                                            <small>PlusGuard</small>
                                        </div>
                                        <span className="act">Switch</span>
                                    </>
                                ) : (
                                    <>
                                        <GreyRing />
                                        <div aria-hidden="true">
                                            <GreyText as="strong" width="5rem" />
                                            <GreyText as="small" width="4rem" />
                                        </div>
                                    </>
                                )}
                            </div>

                            <h2>
                                Suggested for you <span>See all</span>
                            </h2>
                            <div className="suggested" aria-busy={!ready}>
                                {!ready &&
                                    SUGGESTED.map(([, name]) => (
                                        <div key={name} className="person" aria-hidden="true">
                                            <span className="pic" data-pg-skeleton="" />
                                            <div>
                                                <GreyText as="strong" width="4rem" />
                                                <GreyText as="small" width="6.5rem" />
                                            </div>
                                        </div>
                                    ))}
                                {ready &&
                                    SUGGESTED.map(([file, name, note]) => (
                                        <div key={name} className="person">
                                            <Picture name={file} sizes="44px" width={88} />
                                            <div>
                                                <strong>{name}</strong>
                                                <small>{note}</small>
                                            </div>
                                            <span className="act">Follow</span>
                                        </div>
                                    ))}
                            </div>

                            <section className="try">
                                <h2>Try it</h2>
                                <p>
                                    Press an avatar. Tap the right of a story for the next one, the left for the one before; hold
                                    to pause; drag sideways to the next person — on the cube, with a mouse too; after the last
                                    person it closes — or, with the switch, after each one, or never by itself; Escape, × or the
                                    browser&apos;s Back to close — on a phone, pull down too. A click beside the card does nothing. A person seen to the
                                    end goes grey — kept in this browser. A story loads when its avatar is pressed, not before: until it is
                                    there the card shines grey, and its bar waits.
                                </p>
                                <div className="switches">
                                    <div>
                                        <span>Smooth scroll</span>
                                        <Switch query={query} q="lenis" v="">
                                            with Lenis
                                        </Switch>
                                        <Switch query={query} q="lenis" v="0">
                                            without Lenis
                                        </Switch>
                                    </div>
                                    <div>
                                        <span>Scrollbar</span>
                                        <Switch query={query} q="bar" v="">
                                            our scrollbar
                                        </Switch>
                                        <Switch query={query} q="bar" v="0">
                                            the browser&apos;s
                                        </Switch>
                                    </div>
                                    <div>
                                        <span>The viewer</span>
                                        <Switch query={query} q="l" v="">
                                            by screen — cube below 64rem
                                        </Switch>
                                        <Switch query={query} q="l" v="carousel">
                                            carousel
                                        </Switch>
                                        <Switch query={query} q="l" v="cube">
                                            cube
                                        </Switch>
                                    </div>
                                    <div>
                                        <span>Behind a story</span>
                                        <Switch query={query} q="t" v="">
                                            dark
                                        </Switch>
                                        <Switch query={query} q="t" v="light-blur">
                                            light-blur
                                        </Switch>
                                    </div>
                                    <div>
                                        <span>After a person</span>
                                        <Switch query={query} q="e" v="">
                                            next, then close
                                        </Switch>
                                        <Switch query={query} q="e" v="close">
                                            close
                                        </Switch>
                                        <Switch query={query} q="e" v="stay">
                                            next, then stay
                                        </Switch>
                                    </div>
                                    <div>
                                        <span>A picture stays</span>
                                        <Switch query={query} q="d" v="">
                                            5 s
                                        </Switch>
                                        <Switch query={query} q="d" v="3000">
                                            3 s
                                        </Switch>
                                        <Switch query={query} q="d" v="8000">
                                            8 s
                                        </Switch>
                                    </div>
                                    <div>
                                        <span>Seen</span>
                                        <ForgetSeen />
                                    </div>
                                </div>
                                <h2>The stories</h2>
                                <p>
                                    Written once, hidden: <code>data-pg-stories</code> holds a <code>data-pg-stories-user</code> for
                                    each person, and each of theirs is a <code>data-pg-stories-item</code> — a picture, a video, or
                                    any HTML. The viewer is built from copies; this markup is never touched.
                                </p>
                            </section>
                        </aside>
                    </div>
                </div>
                <div className="pg-bodyDown">
                    <footer>
                        About · Help · Press · API · Jobs · Privacy · Terms
                        <br />© 2026 stories — PlusGuard
                    </footer>
                </div>
            </div>

            <div className="messages">
                <Icon name="send" /> Messages{" "}
                <Picture name="avatar-pug" sizes="28px" width={56} />
            </div>

            {ready && <StorySources people={PEOPLE} end={end === "close" || end === "stay" ? end : undefined} duration={duration} />}
        </>
    );
}

/* ---------- The example's own: the colour scheme, one for every example ---- */

function SchemeSwitch() {
    const [choice, setChoice] = useScheme();
    // Before the paint, not after it: no flash of the other one.
    useLayoutEffect(() => {
        const system = matchMedia("(prefers-color-scheme: dark)");
        const apply = () => {
            const dark = choice === "dark" || (choice === "system" && system.matches);
            document.documentElement.dataset.scheme = dark ? "dark" : "light";
        };
        apply();
        system.addEventListener("change", apply);
        return () => system.removeEventListener("change", apply);
    }, [choice]);
    return (
        <div className="scheme" role="group" aria-label="Colour scheme">
            {["system", "light", "dark"].map((c) => (
                <button key={c} type="button" aria-pressed={c === choice} onClick={() => setChoice(c)}>
                    {c[0].toUpperCase() + c.slice(1)}
                </button>
            ))}
        </div>
    );
}

function useScheme() {
    const value = useSyncExternalStore(
        listen,
        () => localStorage.getItem("pg-example-scheme") || "system",
        () => "system",
    );
    const set = (next: string) => {
        localStorage.setItem("pg-example-scheme", next);
        dispatchEvent(new Event("pg-example:kept"));
    };
    return [value, set] as const;
}
function listen(changed: () => void) {
    addEventListener("storage", changed);
    addEventListener("pg-example:kept", changed);
    return () => {
        removeEventListener("storage", changed);
        removeEventListener("pg-example:kept", changed);
    };
}
