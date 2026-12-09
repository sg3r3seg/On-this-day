/* ON THIS DAY — keyword based category matching for Wikipedia items.
 * Wikipedia's "On this day" feed has no category field, so items are matched
 * against their text and the short descriptions of the linked articles.
 * This is a heuristic and the UI says so. */
(function (g) {
  'use strict';

  const RX = {
    israel: new RegExp(
      '\\b(' +
        [
          'israel', 'israeli', 'israelis', 'jerusalem', 'tel aviv', 'haifa', 'zionis[mt]', 'knesset',
          'ben-gurion', 'golda meir', 'yitzhak rabin', 'shimon peres', 'netanyahu', 'menachem begin',
          'ariel sharon', 'gaza', 'west bank', 'palestine', 'palestinian', 'idf', 'mossad', 'entebbe',
          'yom kippur war', 'six-day war', 'suez crisis', 'sinai', 'golan', 'balfour declaration',
          'yishuv', 'haganah', 'irgun', 'oslo accords', 'intifada', 'eichmann', 'eilat', 'negev',
          'beersheba', 'tiberias', 'nazareth', 'mandatory palestine', 'british mandate'
        ].join('|') +
        ')\\b',
      'i'
    ),
    sports: new RegExp(
      '\\b(' +
        [
          'olympic', 'olympics', 'world cup', 'fifa', 'uefa', 'champions league', 'footballer',
          'football', 'soccer', 'basketball', 'nba', 'baseball', 'mlb', 'nfl', 'super bowl', 'tennis',
          'wimbledon', 'golfer', 'golf', 'cricket', 'cricketer', 'rugby', 'boxer', 'boxing',
          'marathon', 'formula one', 'formula 1', 'grand prix', 'athlete', 'athletics', 'swimmer',
          'sprinter', 'cyclist', 'tour de france', 'ice hockey', 'nhl', 'wrestler', 'wrestling',
          'racing driver', 'skier', 'skiing', 'gymnast', 'chess grandmaster', 'stadium', 'medalist',
          'coach', 'sportsman', 'sportswoman', 'volleyball', 'handball', 'maccabi'
        ].join('|') +
        ')\\b',
      'i'
    ),
    games: new RegExp(
      '\\b(' +
        [
          'video games?', 'videogames?', 'computer games?', 'nintendo', 'playstation', 'xbox', 'sega',
          'atari', 'arcade', 'game console', 'game boy', 'gameboy', 'esports', 'e-sports', 'minecraft',
          'pok[eé]mon', 'super mario', 'zelda', 'tetris', 'pac-man', 'world of warcraft', 'mmorpg',
          'game developer', 'game designer', 'sony interactive', 'steam', 'fortnite', 'counter-strike',
          'league of legends', 'call of duty', 'grand theft auto', 'sonic the hedgehog'
        ].join('|') +
        ')\\b',
      'i'
    ),
    film: new RegExp(
      '\\b(' +
        [
          'films?', 'movies?', 'television', 'tv series', 'tv show', 'sitcom', 'actor', 'actress',
          'film director', 'television director', 'screenwriter', 'premiere[ds]?', 'oscars?',
          'academy awards?', 'hollywood', 'emmy', 'netflix', 'cinema', 'animated', 'documentary',
          'bbc', 'miniseries', 'broadcast', 'filmmaker', 'cinematographer', 'comedian', 'sitcoms?',
          'soap opera', 'disney', 'pixar'
        ].join('|') +
        ')\\b',
      'i'
    ),
    music: new RegExp(
      '\\b(' +
        [
          'albums?', 'songs?', 'singles?', 'singer', 'songwriter', 'bands?', 'musician', 'composer',
          'rapper', 'guitarist', 'pianist', 'concert', 'symphony', 'opera', 'record label', 'grammy',
          'billboard', 'vocalist', 'drummer', 'conductor', 'rock', 'hip hop', 'jazz', 'music',
          'violinist', 'bassist', 'eurovision', 'recording artist', 'pop star', 'dj'
        ].join('|') +
        ')\\b',
      'i'
    ),
    tech: new RegExp(
      '\\b(' +
        [
          'invent(?:s|ed|ion|or|ors)?', 'patent(?:s|ed)?', 'computers?', 'software', 'internet',
          'microsoft', 'apple inc', 'google', 'telephone', 'radio', 'satellite', 'rocket',
          'spacecraft', 'nasa', 'space shuttle', 'telescope', 'engineer', 'programming',
          'microprocessor', 'transistor', 'laser', 'steam engine', 'automobile', 'airplane',
          'aircraft', 'scientist', 'physicist', 'chemist', 'computer scientist', 'mathematician',
          'technology', 'website', 'smartphone', 'iphone', 'linux', 'unix', 'operating system',
          'apollo', 'sputnik', 'robot', 'artificial intelligence', 'telegraph', 'vaccine',
          'astronaut', 'cosmonaut', 'space station', 'discovered', 'discovery', 'world wide web',
          'email', 'e-mail', 'facebook', 'twitter', 'youtube', 'amazon', 'tesla', 'spacex',
          'electric', 'nobel prize'
        ].join('|') +
        ')\\b',
      'i'
    )
  };

  const CATEGORY_IDS = Object.keys(RX);

  function haystack(item) {
    const bits = [item.text || ''];
    for (const p of item.pages || []) {
      bits.push(p.title || '', p.description || '');
    }
    return bits.join(' \n ');
  }

  /** Returns the list of category ids an item matches (possibly several). */
  function classify(item) {
    const h = haystack(item);
    return CATEGORY_IDS.filter((id) => RX[id].test(h));
  }

  g.OTD_CATEGORIES = { CATEGORY_IDS, classify };
})(typeof window !== 'undefined' ? window : globalThis);
