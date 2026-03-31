import { useNotifications } from '../../contexts/NotificationContext';
import { formatDistanceToNow } from 'date-fns';

const NOTIF_ICONS = {
  section_completed: '✅',
  entry_edited: '✏️',
  entry_approved: '✅',
  entry_rejected: '❌',
  week_created: '📅',
  deadline_alert: '⚠️',
  missing_section: '🔔',
  new_entry: '📝',
};

export default function NotificationDrawer({ open, onClose }) {
  const { notifications, markRead, markAllRead } = useNotifications();

  return (
    <>
      {open && <div style={{position:'fixed',inset:0,zIndex:199}} onClick={onClose} />}
      <div className={`notif-drawer ${open ? 'open' : ''}`}>
        <div className="notif-drawer-header">
          <span style={{fontWeight: 600, fontSize: '0.9rem'}}>🔔 Notifications</span>
          <div style={{display:'flex', gap:8}}>
            <button className="btn btn-sm btn-cancel" onClick={markAllRead}>Mark all read</button>
            <button className="modal-close" onClick={onClose}>✕</button>
          </div>
        </div>

        {notifications.length === 0 ? (
          <div className="empty-state" style={{padding: '40px 20px'}}>
            <div className="empty-icon">🔔</div>
            <p>No notifications yet</p>
          </div>
        ) : (
          notifications.map(n => (
            <div
              key={n._id}
              className={`notif-item ${!n.isRead ? 'unread' : ''}`}
              onClick={() => markRead(n._id)}
            >
              <div style={{display:'flex', gap:10, alignItems:'flex-start'}}>
                <span style={{fontSize: 18}}>{NOTIF_ICONS[n.type] || '🔔'}</span>
                <div>
                  <div className="notif-title">{n.title}</div>
                  <div className="notif-msg">{n.message}</div>
                  <div className="notif-time">
                    {n.createdAt ? formatDistanceToNow(new Date(n.createdAt), { addSuffix: true }) : ''}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}
