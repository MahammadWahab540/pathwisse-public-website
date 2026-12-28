import { raw } from './html.mjs';
/** Icon set from the Pathwisse design. Each entry is [viewBox, shapes]; stroke colour comes from the text colour. */
export const icons = {
 "branch": [
  "0 0 24 24",
  "<circle cx=\"7\" cy=\"6\" r=\"2.5\"/><circle cx=\"7\" cy=\"18\" r=\"2.5\"/><circle cx=\"17\" cy=\"8\" r=\"2.5\"/><path d=\"M7 8.500v7M17 10.500c0 4-5 3-9 5.5\"/>"
 ],
 "link": [
  "0 0 24 24",
  "<path d=\"M10 14l4-4M8.5 11L6 13.500a3.5 3.5 0 005 5L13.5 16M10.5 8L13 5.500a3.5 3.5 0 015 5L15.5 13\"/>"
 ],
 "mail": [
  "0 0 24 24",
  "<path d=\"M3.5 6h17v12.500h-17zM3.5 7l8.5 6.500L20.5 7\"/>"
 ],
 "tick": [
  "0 0 18 26",
  "<path d=\"M2 13.5l4.5 4.5L16 8\"/>"
 ],
 "briefcase": [
  "0 0 24 24",
  "<path d=\"M3.5 8h17v11.500h-17zM9 8V4.500h6V8M3.5 13h17\"/>"
 ],
 "book": [
  "0 0 24 24",
  "<path d=\"M12 6.500c-2.5-2-5.5-2-8.5-1.500v13.500c3-.5 6-.5 8.5 1.5 2.5-2 5.5-2 8.5-1.500V5c-3-.5-6-.5-8.5 1.500zM12 6.500V20\"/>"
 ],
 "document": [
  "0 0 24 24",
  "<path d=\"M6 3.500h8l4.5 4.500v12.500H6zM13.5 3.500V8.500h5\"/>"
 ],
 "arrow": [
  "0 0 16 16",
  "<path d=\"M3 8h10M9 4l4 4-4 4\"/>"
 ],
 "code": [
  "0 0 24 24",
  "<path d=\"M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5\"/>"
 ],
 "check": [
  "0 0 24 24",
  "<path d=\"M5 12.500l4.5 4.500L19 7.5\"/>"
 ],
 "people": [
  "0 0 24 24",
  "<circle cx=\"9\" cy=\"9\" r=\"3.5\"/><path d=\"M2.5 19c.5-3.5 3-5 6.5-5s6 1.5 6.5 5M15.5 5.500a3.5 3.5 0 010 7M18 14.500c2 .5 3 2 3.5 4.5\"/>"
 ],
 "calendar": [
  "0 0 24 24",
  "<path d=\"M4 6h16v14H4zM4 10.500h16M8.5 3.500V8M15.5 3.500V8\"/>"
 ],
 "chart": [
  "0 0 24 24",
  "<path d=\"M4 20h16M7 20v-7M12 20V6M17 20v-10\"/>"
 ],
 "shield": [
  "0 0 24 24",
  "<path d=\"M12 3.500l7.5 3v5c0 5-3.5 8-7.5 9.5-4-1.5-7.5-4.5-7.5-9.500v-5zM8.5 12l2.5 2.5 4.5-5\"/>"
 ],
 "search": [
  "0 0 24 24",
  "<circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"M16 16l4.5 4.5\"/>"
 ],
 "target": [
  "0 0 24 24",
  "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><circle cx=\"12\" cy=\"12\" r=\"3.5\"/>"
 ],
 "map": [
  "0 0 24 24",
  "<path d=\"M9 4L3.5 6.500v13.500L9 17.500l6 2.5 5.5-2.500V4L15 6.500zM9 4v13.500M15 6.500V20\"/>"
 ],
 "eye": [
  "0 0 24 24",
  "<path d=\"M2.5 12c5-8 14-8 19 0-5 8-14 8-19 0z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>"
 ],
 "chevron": [
  "0 0 22 22",
  "<path d=\"M5 8.5l6 6 6-6\"/>"
 ],
 "left": [
  "0 0 24 24",
  "<path d=\"M20 12H4M10 6l-6 6 6 6\"/>"
 ],
 "right": [
  "0 0 24 24",
  "<path d=\"M4 12h16M14 6l6 6-6 6\"/>"
 ],
 "system": [
  "0 0 36 36",
  "<path d=\"M12 5h12v9H12zM4 23h11v9H4zM21 23h11v9H21zM18 14v5M9.5 23v-4h17v4\"/>"
 ],
 "webhook": [
  "0 0 36 36",
  "<path d=\"M11 10l-7 8 7 8M25 10l7 8-7 8M21 6l-6 24\"/>"
 ],
 "database": [
  "0 0 36 36",
  "<path d=\"M6 12c0-4 20-4 20 0v16c0 4-20 4-20 0zM6 12c0 4 20 4 20 0M6 20c0 4 20 4 20 0\"/>"
 ],
 "lab": [
  "0 0 24 24",
  "<path d=\"M9.5 3.500h5M10.5 3.500v6L4.5 20.500h15l-6-11v-6M8 14.500h8\"/>"
 ],
 "building": [
  "0 0 24 24",
  "<path d=\"M5 20.500V4h9v16.500M14 9.500h5v11M3 20.500h18M8 8h3M8 12h3M8 16h3\"/>"
 ],
 "bars": [
  "0 0 36 36",
  "<path d=\"M5 31h26M9 31V18M18 31V7M27 31V13\"/>"
 ],
 "office": [
  "0 0 36 36",
  "<path d=\"M6 9h24v22H6zM6 16h24M12 5v7M24 5v7M12 23h5\"/>"
 ],
 "openbook": [
  "0 0 36 36",
  "<path d=\"M18 9C14 6 9 6 4 7v21c5-1 10-1 14 2 4-3 9-3 14-2V7c-5-1-10-1-14 2zM18 9v21\"/>"
 ],
 "case": [
  "0 0 36 36",
  "<path d=\"M4 13h28v17H4zM13 13V7h10v6M4 20h28\"/>"
 ],
 "paths": [
  "0 0 36 36",
  "<path d=\"M18 32V21M18 21c0-7-9-5-9-14M18 21c0-7 9-5 9-14M5 11l4-5 4 5M23 11l4-5 4 5\"/>"
 ],
 "nodes": [
  "0 0 36 36",
  "<circle cx=\"18\" cy=\"7\" r=\"4\"/><circle cx=\"7\" cy=\"28\" r=\"4\"/><circle cx=\"29\" cy=\"28\" r=\"4\"/><path d=\"M16 11L9 24M20 11l7 13M11 28h14\"/>"
 ],
 "retrieval": [
  "0 0 36 36",
  "<circle cx=\"16\" cy=\"16\" r=\"10\"/><path d=\"M24 24l8 8M12 16h8M12 12h5\"/>"
 ],
 "guard": [
  "0 0 36 36",
  "<path d=\"M18 4l12 5v9c0 7-5 12-12 14C11 30 6 25 6 18V9zM12 18l4 4 8-8\"/>"
 ],
 "close": [
  "0 0 24 24",
  "<path d=\"M6 6l12 12M18 6L6 18\"/>"
 ],
 "menu": [
  "0 0 24 24",
  "<path d=\"M4 7h16M4 12h16M4 17h16\"/>"
 ],
 "phone": [
  "0 0 24 24",
  "<path d=\"M6 3.5h4l1.500 5-2.500 1.800a12 12 0 005 5l1.800-2.500 5 1.500v4c0 1-1 2-2 2C11 20 4 13 4 5.500c0-1 1-2 2-2z\"/>"
 ],
 "bookmark": [
  "0 0 24 24",
  "<path d=\"M7 4h10v16l-5-3.500L7 20z\"/>"
 ],
 "clock": [
  "0 0 24 24",
  "<circle cx=\"12\" cy=\"12\" r=\"8.500\"/><path d=\"M12 7.500V12l3 2\"/>"
 ]
};
export const iconNames = Object.keys(icons);
export const icon = (name, size = 24, cls = '') => {
  const i = icons[name] || icons.document;
  const small = i[0].endsWith('36 36') ? 2 : i[0].endsWith('16 16') || i[0].endsWith('22 22') ? 1.8 : i[0].endsWith('18 26') ? 2.2 : 1.7;
  return raw(`<svg class="i ${cls}" width="${name === 'tick' ? 18 : size}" height="${name === 'tick' ? 26 : size}" viewBox="${i[0]}" fill="none" stroke="currentColor" stroke-width="${small}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${i[1]}</svg>`);
};
const dots = { done: '<circle cx="11" cy="11" r="11" fill="#16856B"/><path d="M6.500 11.300l3 3 6-6.400" stroke="#fff" stroke-width="2"/>', now: '<circle cx="11" cy="11" r="9.500" fill="#fff" stroke="#2652D5" stroke-width="3"/>', next: '<circle cx="11" cy="11" r="10" fill="#fff" stroke="#A9B6C9" stroke-width="1.500"/>' };
export const dot = state => raw(`<svg class="dot" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${dots[state] || dots.next}</svg>`);
export const logoMark = raw('<svg width="30" height="22" viewBox="0 0 38 28" fill="none" stroke-width="3.200" stroke-linecap="round" aria-hidden="true"><path d="M13 13V6.500C13 5.670 13.670 5 14.500 5H27M14 23H5.500C4.670 23 4 22.330 4 21.500V16.500C4 15.670 4.670 15 5.500 15H17.500C18.330 15 19 14.330 19 13.500V11.500C19 10.670 19.670 10 20.500 10H29" stroke="currentColor"/><circle cx="33" cy="6" r="3" fill="#F7A81B"/></svg>');
/** A letter that posts itself into a mailbox while its button is hovered or focused (`.post-i` in base.css). */
export const postIcon = raw('<svg class="post-i" width="22" height="22" viewBox="0 2 32 28" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><g class="rest"><rect x="5" y="9" width="22" height="14" rx="3"/><path d="M6 10l10 7 10-7"/></g><g class="box"><path d="M18 21h12v-9a4.500 4.500 0 0 0-4.500-4.500H22a4 4 0 0 0-4 4.500M22 7.500c2.500 0 4 1.800 4 4.500v9M24 21v6M21 27h6"/><path class="flag" d="M27 17V5h4v4h-4"/><svg x="0" y="10" width="18.200" height="14" viewBox="0 10 18.200 14"><g class="letter"><rect x="1" y="13.500" width="10" height="7" rx="1.200"/><path d="M2 14.500l4 3 4-3"/></g></svg><path class="door" d="M18 12v9"/></g></svg>');
