import { useState } from "react";
import {
  List,
  Columns3,
  ChartNoAxesColumn,
  SlidersHorizontal,
  ArrowDown,
  ArrowUp,
  RotateCw,
  ChevronRight,
  Folder,
  ArrowUpRight,
} from "lucide-react";
import {
  useDesk,
  Icon,
  Avatar,
  Status,
  Due,
  Priority,
  Head,
  Add,
  SearchBox,
  useDelay,
  Empty,
  Loading,
  Rows,
  CheckOption,
} from "./ui";
import { projects, people, states, priorities, code } from "./data";
export const matches = (t, q) =>
  [t.title, code(t), people[t.u], ...projects[t.p]]
    .join(" ")
    .toLowerCase()
    .includes(q.trim().toLowerCase());
function Chart({ items }) {
  const { go } = useDesk();
  return (
    <div className="chart panel">
      <div>
        <h2>По статусам</h2>
        {states.map((s, i) => {
          const n = items.filter((t) => t.s === i).length;
          return (
            <div key={s}>
              <Status s={i} />
              <progress max={items.length || 1} value={n} className={"s" + i} />
              <b>{n}</b>
            </div>
          );
        })}
      </div>
      <div>
        <h2>Нагрузка команды</h2>
        {people.map((p, i) => (
          <div key={p}>
            <span className="inline">
              <Avatar u={i} />
              {p}
            </span>
            <b>
              {items.filter((t) => t.u === i && t.s !== 4).length} в работе и
              планах
            </b>
          </div>
        ))}
      </div>
    </div>
  );
}
function Board({ items, visible }) {
  const { go, save } = useDesk();
  const [over, set] = useState(null);
  return (
    <div className="board">
      {states.map(
        (s, i) =>
          visible.includes(i) && (
            <section
              key={s}
              className={over === i ? "over" : ""}
              onDragOver={(e) => {
                e.preventDefault();
                set(i);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const t = items.find(
                  (a) => String(a.id) === e.dataTransfer.getData("text/plain"),
                );
                if (t && t.s !== i) save({ ...t, s: i });
                set(null);
              }}
            >
              <h3>
                <Status s={i} />
                <small>{items.filter((t) => t.s === i).length}</small>
              </h3>
              {items
                .filter((t) => t.s === i)
                .map((t) => (
                  <button
                    draggable
                    onDragStart={(e) =>
                      e.dataTransfer.setData("text/plain", t.id)
                    }
                    onDragEnd={() => set(null)}
                    key={t.id}
                    onClick={() => go("item/" + t.id)}
                  >
                    <small>
                      {code(t)} · {projects[t.p][1]}
                    </small>
                    <strong>{t.title}</strong>
                    <div>
                      <Priority r={t.r} />
                      <Due t={t} />
                      <Avatar u={t.u} />
                    </div>
                  </button>
                ))}
            </section>
          ),
      )}
    </div>
  );
}
export function Work({ ticket }) {
  const { all, page, go, refresh, filters, setFilters } = useDesk();
  const key = ticket ? "tickets" : "tasks";
  const {
    q = "",
    visible = [0, 1, 2, 3, 4],
    priority = [],
    sort = 0,
  } = filters[key] || {};
  const update = (patch) =>
    setFilters({ ...filters, [key]: { ...filters[key], ...patch } });
  const [open, setOpen] = useState(false);
  const search = useDelay(q);
  const list = all.filter((t) => t.ticket === ticket);
  const found = list.filter(
    (t) => matches(t, search) && (!priority.length || priority.includes(t.r)),
  );
  const items = found.filter((t) => visible.includes(t.s));
  if (sort) items.sort((a, b) => sort * a.due.localeCompare(b.due));
  const done = list.filter((t) => t.s === 4).length;
  const tabs = [
    ["Список", List, ""],
    ["Канбан", Columns3, "board"],
    ["Аналитика", ChartNoAxesColumn, "stats"],
  ];
  const mode = page[1] || "";
  const reset = () => update({ visible: [0, 1, 2, 3, 4], priority: [], q: "" });
  const toggle = (a, i) =>
    a.includes(i) ? a.filter((n) => n !== i) : [...a, i];
  return (
    <>
      <Head
        title={ticket ? "Заявки" : "Задачи"}
        sub={
          "Активные · " + (list.length - done) + "     /     Готово · " + done
        }
      >
        <Add ticket={ticket} />
      </Head>
      <div className="tabs">
        {tabs.map(([name, I, id]) => (
          <button
            key={id}
            className={mode === id ? "active" : ""}
            onClick={() => go(key + (id ? "/" + id : ""))}
          >
            <I />
            {name}
          </button>
        ))}
      </div>
      <div className="tools">
        <SearchBox
          value={q}
          set={(q) => update({ q })}
          busy={search !== q}
          placeholder={ticket ? "Поиск заявок" : "Поиск задач"}
        />
        <div
          className="filter"
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        >
          <button
            className="outline"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <SlidersHorizontal />
            Фильтры{(priority.length > 0 || visible.length < 5) && <b>•</b>}
          </button>
          {open && (
            <>
              <div className="veil" onClick={() => setOpen(false)} />
              <div
                className="popover"
                onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
              >
                <h3>Статус</h3>
                {states.map((s, i) => (
                  <CheckOption
                    key={s}
                    active={visible.includes(i)}
                    label={<Status s={i} />}
                    count={found.filter((t) => t.s === i).length}
                    click={() => update({ visible: toggle(visible, i) })}
                  />
                ))}
                <h3>Приоритет</h3>
                {priorities.map((p, i) => (
                  <CheckOption
                    key={p}
                    active={priority.includes(i)}
                    label={p}
                    click={() => update({ priority: toggle(priority, i) })}
                  />
                ))}
                <div className="actions">
                  <button onClick={reset}>Сбросить</button>
                  <button className="primary" onClick={() => setOpen(false)}>
                    Готово
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
        <span className="summary">
          Показано {items.length} из {list.length}
        </span>
        <Icon icon={RotateCw} label="Обновить" onClick={refresh} />
      </div>
      {items.length < list.length && (
        <button className="reset" onClick={reset}>
          Скрыто {list.length - items.length} · Сбросить фильтры
        </button>
      )}
      {search !== q ? (
        <Loading />
      ) : !items.length ? (
        <Empty clear={reset} />
      ) : mode === "stats" ? (
        <Chart items={items} />
      ) : mode === "board" ? (
        <Board items={items} visible={visible} />
      ) : (
        <>
          <div className="row labels">
            <span>{ticket ? "Заявка" : "Задача"}</span>
            <span>Статус</span>
            <span>Приоритет</span>
            <span>Исполнитель</span>
            <button onClick={() => update({ sort: sort === 1 ? -1 : 1 })}>
              Срок {sort === 1 ? <ArrowUp /> : <ArrowDown />}
            </button>
          </div>
          <Rows items={items} />
        </>
      )}
    </>
  );
}
export function Catalog({ kind }) {
  const { go, all } = useDesk();
  const [q, set] = useState("");
  const index = { projects: 1, clients: 2, products: 3 }[kind];
  const rows = projects
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.join(" ").toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Head
        title={
          { projects: "Проекты", clients: "Контрагенты", products: "Продукты" }[
            kind
          ]
        }
        sub="6 записей"
      />
      <SearchBox value={q} set={set} placeholder="Поиск по названию" />
      <div className="grid">
        {rows.map(({ p, i }) => {
          const tasks = all.filter((t) => t.p === i && !t.ticket);
          const n = tasks.filter((t) => t.s === 4).length;
          return (
            <button
              className="panel project"
              key={i}
              onClick={() => go("project/" + i)}
            >
              <div className="between">
                <Folder color={p[5]} />
                <ArrowUpRight />
              </div>
              <h2>{p[index]}</h2>
              <p>{p[index === 1 ? 2 : 1]}</p>
              <progress value={n} max={tasks.length} />
              <small>
                Выполнено {n} из {tasks.length} задач
              </small>
            </button>
          );
        })}
      </div>
      {!rows.length && <Empty clear={() => set("")} />}
    </>
  );
}
export function Overview({ id }) {
  const { all, go } = useDesk();
  const p = projects[id];
  const items = p ? all.filter((t) => t.p === id) : all;
  const tickets = items.filter((t) => t.ticket);
  const tasks = items.filter((t) => !t.ticket);
  return (
    <>
      <Head
        title={p ? p[1] : "Главная"}
        sub={p ? p[2] + "  ·  " + p[3] : "Обзор рабочего пространства"}
      >
        <Add p={id} />
      </Head>
      {p && <p className="desc">{p[4]}</p>}
      <div className="metrics">
        {["Активные задачи", "Открытые заявки", "Выполнено задач"].map(
          (l, i) => (
            <div className="panel" key={l}>
              <p>{l}</p>
              <strong>
                {
                  [
                    tasks.filter((t) => t.s !== 4),
                    tickets.filter((t) => t.s !== 4),
                    tasks.filter((t) => t.s === 4),
                  ][i].length
                }
              </strong>
            </div>
          ),
        )}
      </div>
      {[tickets, tasks].map((rows, i) => (
        <section className="part" key={i}>
          <div className="between">
            <h2>{i ? "Задачи" : "Последние заявки"}</h2>
            {!p ? (
              <button onClick={() => go(i ? "tasks" : "tickets")}>
                Все {i ? "задачи" : "заявки"}
                <ChevronRight />
              </button>
            ) : (
              !i && <Add ticket p={id} />
            )}
          </div>
          <Rows items={p ? rows : rows.slice(0, 4)} />
        </section>
      ))}
    </>
  );
}
