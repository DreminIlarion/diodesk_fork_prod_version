import { createRoot } from "react-dom/client";
import { useEffect, useState, useRef } from "react";
import {
  House,
  Ticket,
  SquareCheckBig,
  Folder,
  Building2,
  Package,
  Sun,
  Moon,
  PanelLeft,
  Search,
  ChevronRight,
  Menu,
  X,
  Check,
  ArrowUpRight,
  PanelLeftClose,
} from "lucide-react";
import "@fontsource-variable/mulish/index.css";
import "./style.css";
import { Desk, Icon, Avatar, SearchBox, Loading, Empty, useDelay } from "./ui";
import { Work, Catalog, Overview, matches } from "./work";
import { Detail } from "./detail";
import { seed, projects, states, code } from "./data";
const sections = [
  ["home", "Главная", House],
  ["tickets", "Заявки", Ticket],
  ["tasks", "Задачи", SquareCheckBig],
  ["projects", "Проекты", Folder],
  ["clients", "Контрагенты", Building2],
  ["products", "Продукты", Package],
];
const current = () => location.hash.slice(1) || "tasks";
function Finder({ all, go, close }) {
  const ref = useRef();
  const [q, set] = useState("");
  const search = useDelay(q, 160);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  const results = [
    ...sections
      .filter(([, l]) => l.toLowerCase().includes(search.toLowerCase()))
      .map(([k, l]) => [k, l, "Раздел"]),
    ...all
      .filter((t) => matches(t, search))
      .map((t) => ["item/" + t.id, t.title, code(t)]),
  ].slice(0, 10);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => e.target === ref.current && close()}
      onKeyDown={(e) => {
        if (
          e.key === "Enter" &&
          e.target.tagName === "INPUT" &&
          results.length &&
          search === q
        )
          go(results[0][0]);
      }}
    >
      <div>
        <SearchBox
          focus
          value={q}
          set={set}
          busy={search !== q}
          placeholder="Найти раздел, заявку или задачу"
        />
        <Icon icon={X} label="Закрыть" onClick={close} />
      </div>
      {results.map(([url, label, hint]) => (
        <button key={url} onClick={() => go(url)}>
          <small>{hint}</small>
          {label}
          <ArrowUpRight />
        </button>
      ))}
      {!results.length && <Empty />}
    </dialog>
  );
}
function App() {
  const [all, setAll] = useState(
    () => JSON.parse(localStorage.getItem("demo-items") || "null") || seed,
  );
  const [path, setPath] = useState(current);
  const [light, setLight] = useState(localStorage.getItem("theme") === "light");
  const [mini, setMini] = useState(false),
    [mobile, setMobile] = useState(false),
    [find, setFind] = useState(false);
  const [filters, setFilters] = useState({});
  const [message, notify] = useState("");
  const [loading, setLoading] = useState(true);
  const timer = useRef(),
    toast = useRef();
  const page = path.split("/"),
    [key, id] = page;
  const item = all.find((t) => t.id === +id);
  const active =
    key === "project"
      ? "projects"
      : key === "new" || key === "edit" || key === "item"
        ? item?.ticket || id === "ticket"
          ? "tickets"
          : "tasks"
        : key;
  const title = sections.find(([k]) => k === active)?.[1];
  function refresh() {
    setLoading(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLoading(false), 320);
  }
  function change() {
    setMobile(false);
    setFind(false);
    setPath(current());
    refresh();
    window.scrollTo(0, 0);
  }
  function go(to, replace = false) {
    setMobile(false);
    setFind(false);
    if (current() === to) return;
    history[replace ? "replaceState" : "pushState"](
      { demo: true, from: current() },
      "",
      "#" + to,
    );
    change();
  }
  function back() {
    if (history.state?.demo) history.back();
    else go(active, true);
  }
  useEffect(() => {
    refresh();
    function hot(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setFind(true);
      }
      if (e.key === "Escape") {
        setMobile(false);
        setFind(false);
      }
    }
    window.addEventListener("keydown", hot);
    window.addEventListener("popstate", change);
    return () => {
      window.removeEventListener("keydown", hot);
      window.removeEventListener("popstate", change);
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = light ? "light" : "dark";
    localStorage.setItem("theme", light ? "light" : "dark");
  }, [light]);
  function save(t, open = false) {
    const exists = all.some((k) => k.id === t.id);
    const next = exists ? all.map((k) => (k.id === t.id ? t : k)) : [t, ...all];
    localStorage.setItem("demo-items", JSON.stringify(next));
    setAll(next);
    notify(open ? "Сохранено · " + code(t) : code(t) + " · " + states[t.s]);
    clearTimeout(toast.current);
    toast.current = setTimeout(() => notify(""), 2700);
    if (open) {
      if (key === "edit" && history.state?.from === "item/" + t.id)
        history.back();
      else go("item/" + t.id, true);
    }
  }
  return (
    <Desk.Provider
      value={{ all, go, page, save, back, refresh, filters, setFilters }}
    >
      <div
        className={"shell " + (mini ? "mini " : "") + (mobile ? "mobile" : "")}
      >
        {mobile && <div className="shade" onClick={() => setMobile(false)} />}
        <nav>
          <div className="brand">
            <svg viewBox="0 0 36 32" width="34">
              <path fill="#ed3938" d="M11 1H27L16 17H0Z" />
              <path fill="#bd2527" d="M20 15H36L25 31H9Z" />
            </svg>
            <strong>DIO Desk</strong>
            <Icon
              icon={X}
              label="Закрыть меню"
              onClick={() => setMobile(false)}
            />
          </div>
          <div className="navlinks">
            {sections.map(([k, label, I], index) => (
              <div key={k}>
                {(index === 0 || index === 4) && (
                  <h4>{index ? "Справочники" : "Рабочая область"}</h4>
                )}
                <button
                  className={active === k ? "chosen" : ""}
                  title={label}
                  onClick={() => go(k)}
                >
                  <I />
                  <span>{label}</span>
                  {k === "tickets" && (
                    <small>
                      {all.filter((t) => t.ticket && t.s !== 4).length}
                    </small>
                  )}
                </button>
              </div>
            ))}
            <h4>Быстрый доступ</h4>
            {projects.slice(0, 3).map((p, i) => (
              <button key={i} title={p[1]} onClick={() => go("project/" + i)}>
                <i style={{ background: p[5] }} />
                <span>{p[1]}</span>
              </button>
            ))}
          </div>
          <div className="account">
            <Avatar u={4} />
            <div>
              <strong>Алексей Петров</strong>
              <small>Администратор</small>
            </div>
          </div>
        </nav>
        <main>
          <header>
            <Icon
              icon={mini ? PanelLeft : PanelLeftClose}
              label="Свернуть меню"
              onClick={() => setMini(!mini)}
            />
            <Icon icon={Menu} label="Меню" onClick={() => setMobile(true)} />
            <button onClick={() => go(active)}>{title}</button>
            {key !== active && (
              <>
                <ChevronRight />
                <span>
                  {key === "project"
                    ? projects[id]?.[1]
                    : item
                      ? code(item)
                      : "Создание"}
                </span>
              </>
            )}
            <button
              className="finder"
              onClick={() => setFind(true)}
              aria-label="Быстрый поиск"
            >
              <Search />
              <span>Быстрый поиск</span>
              <kbd>Ctrl K</kbd>
            </button>
            <Icon
              icon={light ? Moon : Sun}
              label={light ? "Тёмная тема" : "Светлая тема"}
              onClick={() => setLight(!light)}
            />
          </header>
          <article key={path} aria-busy={loading}>
            {loading ? (
              <Loading />
            ) : key === "tasks" || key === "tickets" ? (
              <Work ticket={key === "tickets"} />
            ) : key === "home" || key === "project" ? (
              <Overview id={id === undefined ? undefined : +id} />
            ) : key === "new" || (["item", "edit"].includes(key) && item) ? (
              <Detail item={item} edit={key !== "item"} />
            ) : ["projects", "clients", "products"].includes(key) ? (
              <Catalog kind={key} />
            ) : (
              <Empty />
            )}
          </article>
        </main>
        {find && <Finder all={all} go={go} close={() => setFind(false)} />}
        {message && (
          <div className="toast" role="status">
            <Check />
            {message}
          </div>
        )}
      </div>
    </Desk.Provider>
  );
}
createRoot(document.getElementById("root")).render(<App />);
import "./layout.css";
