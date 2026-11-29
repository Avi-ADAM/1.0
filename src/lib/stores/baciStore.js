import { writable } from 'svelte/store';

const getInitialState = () => ({
    projectName_value: "",
    desP: "",
    desPl: "",
    linkP: "",
    imageId: 50,
    selected: [],
    restime: "feh",
    timeToP: "already",
    ont: false,
    // When the rikma splits its profits (PLAN_SPLIT_SCHEDULE): a cycle the founder sees from day one.
    splitRule: { freq: 'monthly', day: 1 }
});

export const baciStore = writable(getInitialState());

export const resetBaciStore = () => {
    baciStore.set(getInitialState());
};
