import { HighlightsWidget, type HighlightsWidgetProps } from './HighlightsWidget'

export type TopArtistCardProps = HighlightsWidgetProps

export function TopArtistCard(props: TopArtistCardProps) {
  return <HighlightsWidget {...props} />
}
