// Mobil: seznamy (nákup, domácnost, ...)
import { useState } from "react";
import * as api from "../api.js";
import { useLive } from "../lib/useLive.js";
import { Card, Empty } from "../components/ui.jsx";

export default function ListsPage() {
  const [data, reload] = useLive(
    async () => ({ lists: await api.getLists(), items: await api.getListItems() }),
    ["lists", "list_items"]
  );
  const [selectedId, setSelectedId] = useState(null);
  const [newItem, setNewItem] = useState("");
  const [newList, setNewList] = useState("");

  if (!data) return <p className="loading">Načítám…</p>;

  const list = data.lists.find((l) => l.id === selectedId) || data.lists[0];
  const items = list ? data.items.filter((i) => i.list_id === list.id) : [];
  const openItems = items.filter((i) => !i.done);
  const doneItems = items.filter((i) => i.done);

  async function addItem(e) {
    e.preventDefault();
    await api.addListItem(list.id, newItem.trim());
    setNewItem("");
    reload();
  }

  async function addList(e) {
    e.preventDefault();
    await api.addList(newList.trim(), "📝");
    setNewList("");
    reload();
  }

  async function removeList() {
    if (!confirm(`Opravdu smazat seznam „${list.name}“ i s položkami?`)) return;
    await api.deleteList(list.id);
    setSelectedId(null);
    reload();
  }

  return (
    <>
      <div className="chips">
        {data.lists.map((l) => (
          <button key={l.id} className={list && l.id === list.id ? "active" : ""} onClick={() => setSelectedId(l.id)}>
            {l.emoji} {l.name}
          </button>
        ))}
      </div>

      {list && (
        <Card title={`${list.emoji} ${list.name}`} action={<button className="link danger" onClick={removeList}>Smazat seznam</button>}>
          <form className="inline-form" onSubmit={addItem}>
            <input placeholder="Přidat položku…" value={newItem} onChange={(e) => setNewItem(e.target.value)} required />
            <button className="primary">+</button>
          </form>

          {openItems.length === 0 && <Empty>Seznam je prázdný</Empty>}
          {openItems.map((item) => (
            <ListItem key={item.id} item={item} onChange={reload} />
          ))}

          {doneItems.length > 0 && (
            <>
              <div className="card-head small">
                <h3>Hotovo ({doneItems.length})</h3>
                <button className="link" onClick={() => api.deleteDoneItems(list.id).then(reload)}>Smazat hotové</button>
              </div>
              {doneItems.map((item) => (
                <ListItem key={item.id} item={item} onChange={reload} />
              ))}
            </>
          )}
        </Card>
      )}

      <Card title="Nový seznam">
        <form className="inline-form" onSubmit={addList}>
          <input placeholder="Např. Dárky, Na chatu…" value={newList} onChange={(e) => setNewList(e.target.value)} required />
          <button className="primary">+</button>
        </form>
      </Card>
    </>
  );
}

function ListItem({ item, onChange }) {
  return (
    <div className={"row" + (item.done ? " done" : "")}>
      <button className="checkbox" onClick={() => api.setListItemDone(item.id, !item.done).then(onChange)}>
        {item.done ? "✓" : ""}
      </button>
      <span className="grow">{item.text}</span>
      <button className="delete" onClick={() => api.deleteListItem(item.id).then(onChange)}>✕</button>
    </div>
  );
}
