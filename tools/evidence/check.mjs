#!/usr/bin/env node
// Proves the coach is not making things up: every quote in src/coach/evidence.js must be found, word for word, in the source it names.
// Sources are fetched afresh (PubMed records, open full text on PubMed Central, public pages). Nothing is sent but the document ids.
//   node tools/evidence/check.mjs [--write] [--cache dir]    --write also refreshes src/coach/sources.json (titles, authors, years: from PubMed, never typed by hand)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { CLAIMS, TOPICS } from '../../src/coach/evidence.js';
import { MUSCLES } from '../../src/coach/anatomy.js';
import { PAGES } from '../../src/coach/pages.js';
import { MOVES } from './moves.mjs';

const arg = ( k ) => { const i = process.argv.indexOf( k ); return i < 0 ? null : process.argv[ i + 1 ] ?? true; }, dir = arg( '--cache' ); if ( dir ) mkdirSync( dir, { recursive: true } );
const get = ( name, url ) => { const f = dir && `${ dir }/${ name }`; if ( f && existsSync( f ) ) return readFileSync( f ); for ( let t = 0; ; t ++ ) try { const b = execFileSync( 'curl', [ '-sSfL', '--compressed', '-m', '90', '-A', 'Mozilla/5.0 (evidence check)', url ], { maxBuffer: 1 << 28 } ); if ( f ) writeFileSync( f, b ); return b; } catch ( e ) { if ( t > 2 ) throw new Error( `${ url }: ${ String( e.stderr ).trim() }` ); execFileSync( 'sleep', [ String( 2 + t * 3 ) ] ); } };
const ent = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', deg: '°', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”' }, text = ( s ) => s.replace( /<(script|style)[\s\S]*?<\/\1>/g, ' ' ).replace( /<[^>]+>/g, '\u0001' ).replace( /&#x([\da-f]+);/gi, ( _, h ) => String.fromCodePoint( parseInt( h, 16 ) ) ).replace( /&#(\d+);/g, ( _, d ) => String.fromCodePoint( + d ) ).replace( /&(\w+);/g, ( m, n ) => ent[ n ] ?? m );
/** Same words, whatever the markup, line breaks and curly quotes. */
const flat = ( s ) => text( s ).normalize( 'NFKC' ).replace( /[‘’]/g, "'" ).replace( /[“”]/g, '"' ).replace( /[\s\u0001]+/g, '' ).toLowerCase();
const EU = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?retmode=xml', docs = {}, bad = [], records = {};

const pm = [ ...new Set( CLAIMS.map( ( c ) => c[ 2 ] ).filter( ( s ) => /^\d/.test( s ) ) ) ], ids = [ ...new Set( [ ...pm.map( ( s ) => s.replace( 'f', '' ) ), ...Object.values( MUSCLES ).map( ( m ) => m[ 2 ] ) ] ) ];
const xml = get( `pubmed-${ ids.length }.xml`, `${ EU }&db=pubmed&id=${ ids.join( ',' ) }` ).toString();
for ( const a of xml.split( /<Pubmed(?:Book)?Article>/ ).slice( 1 ) ) {

	const one = ( re ) => text( a.match( re )?.[ 1 ] ?? '' ).replace( /[\s\u0001]+/g, ' ' ).trim(), id = one( /<PMID[^>]*>(\d+)/ ), art = a.slice( a.indexOf( '<ArticleIdList>', Math.max( 0, a.indexOf( '<PubmedData>' ) ) ) ), link = ( t ) => art.slice( 0, art.indexOf( '</ArticleIdList>' ) ).match( new RegExp( `IdType="${ t }">([^<]+)` ) )?.[ 1 ];
	const people = [ ...a.matchAll( /<Author [\s\S]*?<\/Author>/g ) ].map( ( m ) => m[ 0 ].match( /<(?:LastName|CollectiveName)>([\s\S]*?)<\// )?.[ 1 ] ).filter( Boolean ).map( ( s ) => text( s ).replace( /[\s\u0001]+/g, ' ' ).trim() );
	docs[ id ] = [ ...a.matchAll( /<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/g ) ].map( ( m ) => m[ 1 ] ).join( ' ' ) + one( /<ArticleTitle[^>]*>([\s\S]*?)<\/ArticleTitle>/ ); records[ id ] = { t: one( /<ArticleTitle[^>]*>([\s\S]*?)<\/ArticleTitle>/ ).replace( /\.$/, '' ), a: people.length > 2 ? `${ people[ 0 ] } et al.` : people.join( ' and ' ), j: one( /<ISOAbbreviation>([\s\S]*?)<\// ) || one( /<BookTitle[^>]*>([\s\S]*?)<\// ), y: + ( a.match( /<PubDate>[\s\S]*?(\d{4})/ )?.[ 1 ] ), url: link( 'doi' ) ? `https://doi.org/${ link( 'doi' ) }` : `https://pubmed.ncbi.nlm.nih.gov/${ id }/`, pmid: id, pmc: link( 'pmc' ) };
	if ( /<PublicationType[^>]*>Retracted Publication|RefType="RetractionIn"/.test( a ) ) bad.push( `${ id } has been RETRACTED` );

}
for ( const s of pm.filter( ( s ) => s.endsWith( 'f' ) ) ) { const id = s.slice( 0, - 1 ), pmc = records[ id ]?.pmc; if ( ! pmc ) { bad.push( `${ id } has no open full text` ); continue; } docs[ s ] = get( `${ pmc }.xml`, `${ EU }&db=pmc&id=${ pmc.slice( 3 ) }` ).toString().replace( /<xref[^>]*ref-type="bibr"[\s\S]*?<\/xref>/g, '' ); if ( ! dir ) execFileSync( 'sleep', [ '0.4' ] ); }
for ( const [ k, p ] of Object.entries( PAGES ) ) { records[ k ] = { t: p.title, a: p.by, y: p.year, url: p.url }; const b = get( `${ k }.${ p.pdf ? 'pdf' : 'html' }`, p.url ); if ( ! p.pdf ) { docs[ k ] = b.toString(); continue; } const f = `${ dir ?? '/tmp' }/${ k }.pdf`; writeFileSync( f, b ); docs[ k ] = execFileSync( 'pdftotext', [ f, '-' ], { maxBuffer: 1 << 28 } ).toString().replace( /\d* ?(ATP 7-22\.02 \(INCL C1\)|01 October 20\d\d)/g, ' ' ); }

const have = Object.fromEntries( Object.entries( docs ).map( ( [ k, v ] ) => [ k, flat( v ) ] ) ), seen = new Set();
for ( const [ id, topic, src, say, quote, tags ] of CLAIMS ) {

	if ( seen.has( id ) ) bad.push( `${ id } is used twice` ); seen.add( id ); if ( ! TOPICS[ topic ] ) bad.push( `${ id }: topic ${ topic }` );
	if ( ! have[ src ] ) bad.push( `${ id }: no source ${ src }` ); else if ( ! have[ src ].includes( flat( quote ) ) ) bad.push( `${ id }: NOT in ${ src }: “${ quote }”` );
	for ( const t of tags.split( ' ' ) ) if ( t[ 0 ] !== '#' && ! MOVES.includes( t ) ) bad.push( `${ id }: unknown exercise ${ t }` ); if ( ! say ) bad.push( `${ id }: nothing to say` );

}
for ( const [ k, [ name, , src, quote ] ] of Object.entries( MUSCLES ) ) if ( ! have[ src ]?.includes( flat( quote ) ) ) bad.push( `${ name }: NOT in ${ src }: “${ quote }” (${ k })` );
for ( const m of MOVES ) { const n = CLAIMS.filter( ( c ) => c[ 5 ].split( ' ' ).includes( m ) ).length; if ( n < 2 ) bad.push( `${ m } has only ${ n } claims` ); }
if ( process.argv.includes( '--write' ) ) writeFileSync( new URL( '../../src/coach/sources.json', import.meta.url ), JSON.stringify( Object.fromEntries( Object.entries( records ).map( ( [ k, r ] ) => [ k, Object.fromEntries( Object.entries( r ).filter( ( [ n, v ] ) => v && n !== 'pmc' ) ) ] ) ), null, 1 ) );
console.log( bad.length ? bad.join( '\n' ) : 'every quote found' ); console.log( `${ CLAIMS.length } claims, ${ Object.keys( MUSCLES ).length } muscles, ${ Object.keys( records ).length } sources, ${ bad.length } problems` ); process.exit( bad.length ? 1 : 0 );
