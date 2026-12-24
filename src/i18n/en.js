// Englische Texte, zusammengeführt aus den Teilwörterbüchern
import ui from './en/ui.js';
import engine from './en/engine.js';
import data from './en/data.js';
import shell from './en/shell.js';
import input from './en/input.js';
import story from './en/story.js';
import secrets from './en/secrets.js';
import crew from './en/crew.js';
import multi from './en/multi.js';

export const EN = { ...data, ...engine, ...shell, ...ui, ...input, ...story, ...secrets, ...crew, ...multi };
