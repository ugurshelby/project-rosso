import { PinnedPlaylists, type PinnedPlaylistsProps } from './PinnedPlaylists'

export type PinnedPlaylistProps = PinnedPlaylistsProps

export function PinnedPlaylist(props: PinnedPlaylistProps) {
  return <PinnedPlaylists {...props} />
}
