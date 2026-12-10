// Englische Texte, zusammengeführt aus den Teilwörterbüchern
import ui from './en/ui.js';
import engine from './en/engine.js';
import data from './en/data.js';
import shell from './en/shell.js';
import input from './en/input.js';

export const EN = { ...data, ...engine, ...shell, ...ui, ...input };
