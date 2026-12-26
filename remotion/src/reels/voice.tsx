/**
 * The narration, and the clock the scenes run on.
 * voice.json is written by fit-voice.py: how long every line is, and when each of its words starts.
 */
import React from 'react';
import {Audio, Sequence, staticFile} from 'remotion';
import {FPS} from './kit';
import data from './voice.json';

export type Line = {
  src: string;
  /** the scene's frame on which the line starts, and the one on which it is over */
  at: number;
  end: number;
  /** the scene's frame on which each word starts */
  w: number[];
};

type Spoken = {dur: number; words: [string, number][]};

export const voiceOf =
  (reel: keyof typeof data) =>
  (id: string, at: number): Line => {
    const line = (data[reel] as unknown as Record<string, Spoken>)[id];
    return {
      src: `${reel}/${id}.mp3`,
      at,
      end: at + Math.ceil(line.dur * FPS),
      w: line.words.map(([, t]) => at + Math.round(t * FPS)),
    };
  };

/** A scene lasts as long as what is said in it, a breath, and the transition out of it. */
export const sceneFor = (line: Line, transition: number, breath = 2) => line.end + breath + transition;

export const Voice: React.FC<{line: Line}> = ({line}) => (
  <Sequence from={line.at} layout="none">
    <Audio src={staticFile(line.src)} />
  </Sequence>
);
