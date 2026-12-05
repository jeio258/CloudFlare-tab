interface Props {
  open: boolean;
  title: string;
  content: string;
  onClose: () => void;
}

/** 右下角公告浮层：样式全部来自 app.css 的 .announcement */
export function Announcement({ open, title, content, onClose }: Props) {
  if (!open) return null;
  return (
    <div className="announcement" role="dialog" aria-label={title}>
      <div className="head">
        <div className="title">{title}</div>
        <button className="close" type="button" aria-label="关闭公告" onClick={onClose}>×</button>
      </div>
      <div className="content">{content}</div>
    </div>
  );
}
