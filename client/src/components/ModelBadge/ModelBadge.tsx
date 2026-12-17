import styles from './ModelBadge.module.css'

// The exact model id behind a bot, as a small badge in a fixed-width font, so a visitor
// can see precisely which model wrote each reply.
export function ModelBadge({ modelId }: { modelId: string }) {
  return <code className={styles.badge}>{modelId}</code>
}
