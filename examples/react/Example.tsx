"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { initStories, showStoriesNotice, forgetStoriesSeen } from "@plusguard/stories";
import "@plusguard/stories/index.css";

/*
 * Mount once, high in the tree: one listener answers every avatar, those
 * rendered later too. With Lenis, give it autoToggle: true — the page then
 * stays still while the viewer is open.
 *
 * early.js goes in the root layout's <head>, inline (README, React): it
 * marks a seen ring before React hydrates the button — so each
 * data-pg-stories-open button has suppressHydrationWarning.
 */
export function Stories() {
    useEffect(() => initStories(), []);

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
} & ({ image: string; alt: string } | { video: string } | { html: ReactNode });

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

export const PEOPLE: Person[] = [
    {
        id: "ada",
        name: "ada",
        avatar: `${M}/avatar-canoe.jpg`,
        joined: "March 2018",
        place: "Türkiye",
        stories: [
            {
                image: `${M}/story-canoe.jpg`,
                alt: "A canoe on a lake",
                time: "2h",
                music: "Chopin · Étude in A-flat major",
                musicSrc: `${M}/chopin-etude.m4a`,
                duration: 15000,
            },
            { image: `${M}/story-canyon.jpg`, alt: "Canyon walls", time: "2h" },
            { image: `${M}/story-mist.jpg`, alt: "Mountains in the mist", time: "1h" },
        ],
    },
    {
        id: "mert",
        name: "mert",
        avatar: `${M}/avatar-pug.jpg`,
        joined: "August 2019",
        place: "Türkiye",
        stories: [
            { image: `${M}/story-puppy.jpg`, alt: "A black puppy", time: "6h", music: "Original audio" },
            // Words in another language, and their translation: a CMS would
            // write the translation where the site's language differs.
            {
                time: "5h",
                original: "Bugün battaniyeden çıkmıyorum ❤️",
                translation: "Not leaving the blanket today ❤️",
                html: (
                    <div className="sticker-story">
                        <img loading="lazy" src={`${M}/story-pug.jpg`} alt="A dog in a blanket" />
                        <p className="sticker">Bugün battaniyeden çıkmıyorum ❤️</p>
                    </div>
                ),
            },
        ],
    },
    {
        id: "deniz",
        name: "deniz",
        avatar: `${M}/avatar-river.jpg`,
        joined: "June 2020",
        place: "Norway",
        stories: [
            { image: `${M}/story-river.jpg`, alt: "A river between rocks", time: "8h", liked: true, music: "North Echo · Fjord Lights" },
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
        avatar: `${M}/avatar-plusguard.jpg`,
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
        avatar: `${M}/avatar-jellyfish.jpg`,
        joined: "May 2017",
        place: "Portugal",
        stories: [
            { image: `${M}/story-jellyfish.jpg`, alt: "A jellyfish", time: "12h" },
            // A landscape picture: cover crops it to the card.
            { image: `${M}/story-field.jpg`, alt: "A field under a cloudy sky", time: "11h" },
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

/*
 * The avatars: any button, anywhere, opens a person by id. The ring — a
 * band of colour, a gap, the photo on a grey disc that holds its place —
 * goes grey and thinner on data-pg-stories-seen="true". Its CSS is in the
 * README ("The avatars") and the static example.
 */
export function Avatars({ people = PEOPLE }: { people?: Person[] }) {
    return (
        <div className="avatars">
            {people.map((p) => (
                <button key={p.id} type="button" data-pg-stories-open={p.id} suppressHydrationWarning>
                    <span className="ring pg-imageGroup">
                        <img src={p.avatar} width={160} height={160} alt="" />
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
                <div className="picture pg-imageGroup">
                    <img src={image} width={1080} height={1350} alt="" loading="lazy" />
                </div>
                <header>
                    <button type="button" data-pg-stories-open={person.id} aria-label={`${person.name}'s stories`} suppressHydrationWarning>
                        <span className="ring pg-imageGroup">
                            <img src={person.avatar} width={80} height={80} alt="" />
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
    people = PEOPLE,
    end,
    duration,
    reactions = "😂 😮 😍 😢 👏 🔥 🎉 💯",
}: {
    people?: Person[];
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
            <div data-pg-stories-more className="more">
                <button type="button" className="more-button" aria-label="More" aria-haspopup="menu" aria-expanded="false">
                    <Icon name="dotsBig" solid />
                </button>
                <div className="more-menu" role="menu" hidden>
                    <button type="button" role="menuitem" className="danger" data-open="report">
                        Report
                    </button>
                    <button type="button" role="menuitem" data-open="about">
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
                    data-pg-stories-avatar={p.avatar}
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
                            {"image" in s && <img loading="lazy" src={s.image} alt={s.alt} />}
                            {"video" in s && <video src={s.video} muted playsInline preload="none" />}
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
 * - The "⋯": the site's own menu, and the windows it opens (a <dialog>).
 *   The viewer only holds the story while the button says it is open
 *   (aria-expanded="true"). A site would do this with targetFunctions; the
 *   example keeps to itself, so it needs no other package.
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
    const opener = useRef<HTMLElement | null>(null); // the "⋯" whose menu opened the window
    const [shown, setShown] = useState<{ kind: "report" | "about"; person: Person } | null>(null);

    useEffect(() => {
        const setOpen = (button: Element, open: boolean) => {
            button.setAttribute("aria-expanded", String(open));
            (button.nextElementSibling as HTMLElement).hidden = !open;
        };
        const closeMenus = () =>
            document.querySelectorAll(".more-button[aria-expanded='true']").forEach((b) => {
                if (b !== opener.current) setOpen(b, false);
            });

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
            // Escape: the open menu first — the viewer leaves the keys to it.
            if (e.key === "Escape" && !sheet.current?.open) closeMenus();
            const box = (e.target as Element).closest?.(".reply textarea") as HTMLTextAreaElement | null;
            if (!box || e.key !== "Enter" || e.shiftKey) return;
            e.preventDefault();
            box.form?.requestSubmit();
        };
        const onClick = (e: MouseEvent) => {
            const target = e.target as Element;
            const button = target.closest(".more-button");
            if (button) {
                const open = button.getAttribute("aria-expanded") !== "true";
                closeMenus();
                return setOpen(button, open);
            }
            const item = target.closest<HTMLElement>(".more-menu [data-open]");
            if (item) {
                const owner = item.closest(".more")!.querySelector<HTMLElement>(".more-button")!;
                (owner.nextElementSibling as HTMLElement).hidden = true; // the menu goes; the window keeps it "open"
                const card = owner.closest("[data-pg-stories-for]")!;
                opener.current = owner;
                setShown({ kind: item.dataset.open as "report" | "about", person: byId(card.getAttribute("data-pg-stories-for")!) });
                return;
            }
            if (!target.closest(".more-menu")) closeMenus();
        };
        document.addEventListener("input", onInput);
        document.addEventListener("submit", onSubmit);
        document.addEventListener("keydown", onKey);
        document.addEventListener("click", onClick);
        return () => {
            document.removeEventListener("input", onInput);
            document.removeEventListener("submit", onSubmit);
            document.removeEventListener("keydown", onKey);
            document.removeEventListener("click", onClick);
        };
    }, []);

    // The window opens once its content is there.
    useEffect(() => {
        if (shown && !sheet.current?.open) sheet.current?.showModal();
    }, [shown]);

    const onClose = () => {
        if (opener.current) {
            opener.current.setAttribute("aria-expanded", "false");
            (opener.current.nextElementSibling as HTMLElement).hidden = true;
        }
        opener.current = null;
        setShown(null);
    };

    return (
        <dialog
            ref={sheet}
            className="sheet"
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
                        <span className="pic pg-imageGroup">
                            <img src={shown.person.avatar} alt="" />
                        </span>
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

/* The layout: a stylesheet's say. By screen — the cube on a tablet and a
   phone, the carousel above — or one for every screen. */
function Layout({ layout }: { layout: string | null }) {
    useEffect(() => {
        if (!layout) return;
        document.documentElement.style.setProperty("--pg-stories-layout", layout);
        return () => {
            document.documentElement.style.removeProperty("--pg-stories-layout");
        };
    }, [layout]);
    return layout ? null : <style>{":root { --pg-stories-layout: cube; } @media (min-width: 64rem) { :root { --pg-stories-layout: carousel; } }"}</style>;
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
    ["avatar-kerem.jpg", "kerem", "Followed by ada"],
    ["avatar-field.jpg", "atlas.studio", "Suggested for you"],
    ["avatar-lale.jpg", "lale", "Followed by selin"],
    ["avatar-mavi-cafe.jpg", "mavi.cafe", "Suggested for you"],
    ["avatar-yusuf.jpg", "yusuf", "Followed by deniz"],
];

export default function Example() {
    const query = useQuery();
    const end = query.get("e");
    const duration = Number(query.get("d")) || undefined;
    const me = byId("plusguard");

    return (
        <>
            <Stories />
            <CardParts />
            <Layout layout={query.get("l")} />
            <Theme theme={query.get("t")} />

            <header className="topbar">
                <span className="wordmark">stories</span>
                <Icon name="heart" />
            </header>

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
                    <span className="pic pg-imageGroup">
                        <img src={me.avatar} width={64} height={64} alt="" />
                    </span>
                </span>
                <span className="wide push">
                    <Icon name="menu" />
                </span>
                <span className="wide">
                    <Icon name="grid" />
                </span>
            </nav>

            <div className="page">
                <main className="feed">
                    <SchemeSwitch />
                    <div className="tabs">
                        <span>For you</span>
                        <span>Following</span>
                    </div>
                    <Avatars />
                    <Post person={byId("ada")} image={`${M}/post-ada.jpg`} time="2h" likes={128} caption="A lake at dawn — the stories have the rest." comments={12} />
                    <Post person={byId("deniz")} image={`${M}/post-deniz.jpg`} time="5h" likes={86} caption="Two of us, one walk." comments={4} />
                    <Post person={byId("selin")} image={`${M}/post-selin.jpg`} time="1d" likes={214} caption="Morning light, and nothing else." comments={23} />
                </main>

                <aside className="side">
                    <div className="person">
                        <button type="button" data-pg-stories-open={me.id} aria-label={`${me.name}'s stories`} suppressHydrationWarning>
                            <span className="ring pg-imageGroup">
                                <img src={me.avatar} width={88} height={88} alt="" />
                            </span>
                        </button>
                        <div>
                            <strong>plusguard</strong>
                            <small>PlusGuard</small>
                        </div>
                        <span className="act">Switch</span>
                    </div>

                    <h2>
                        Suggested for you <span>See all</span>
                    </h2>
                    <div className="suggested">
                        {SUGGESTED.map(([file, name, note]) => (
                            <div key={name} className="person">
                                <span className="pic pg-imageGroup">
                                    <img src={`${M}/${file}`} width={88} height={88} alt="" />
                                </span>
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
                            end goes grey — kept in this browser.
                        </p>
                        <div className="switches">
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

                    <footer>
                        About · Help · Press · API · Jobs · Privacy · Terms
                        <br />© 2026 stories — PlusGuard
                    </footer>
                </aside>
            </div>

            <div className="messages">
                <Icon name="send" /> Messages{" "}
                <span className="pic pg-imageGroup">
                    <img src={`${M}/avatar-pug.jpg`} width={56} height={56} alt="" />
                </span>
            </div>

            <StorySources
                end={end === "close" || end === "stay" ? end : undefined}
                duration={duration}
            />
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
