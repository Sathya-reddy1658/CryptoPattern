import { env, onThisComputer } from "./env";

export const isLocal = () => onThisComputer(env());
