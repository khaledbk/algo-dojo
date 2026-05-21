export class PlaylistIterator {
  private index: number = 0;

  constructor(private songs: string[]) {}

  hasNext(): boolean {
    return this.index < this.songs.length;
  }

  next(): string | null {
    if (!this.hasNext()) {
      return null;
    }

    const song = this.songs[this.index];
    this.index += 1;
    return song;
  }
}

export class Playlist {
  constructor(private songs: string[]) {}

  createIterator(): PlaylistIterator {
    return new PlaylistIterator(this.songs);
  }
}

export async function runIteratorExample(): Promise<void> {
  const playlist = new Playlist(["Song A", "Song B", "Song C"]);
  const iterator = playlist.createIterator();

  while (iterator.hasNext()) {
    console.log("Now playing:", iterator.next());
  }
}
