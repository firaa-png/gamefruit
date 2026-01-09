/* Simple match-3 game logic (grid 6x6) using emoji fruits.
 - Click a tile, then click neighbor to swap. Matches of 3+ clear and fall down.
 - Score increments by number of tiles cleared. Moves decremented per swap.
*/

const ROWS = 6;
const COLS = 6;
const MOVES_START = 30;
const FRUITS = ['🍓','🍌','🥝','🍑','🍆','🍊'];

let board = [];
let score = 0;
let moves = MOVES_START;
let selected = null;
let isProcessing = false;

let boardEl, scoreEl, movesEl, restartBtn, statusEl;

function initElements(){
  boardEl = document.getElementById('board');
  scoreEl = document.getElementById('score');
  movesEl = document.getElementById('moves');
  restartBtn = document.getElementById('restart');
  statusEl = document.getElementById('status');
}

function setStatus(msg){
  if(statusEl) statusEl.textContent = msg;
  console.log('[Game status]', msg);
}

document.addEventListener('DOMContentLoaded', ()=>{
  try{
    initElements();
    setStatus('Initializing game...');
    // init
    createBoard();
    render();
    setStatus('Ready — click a tile then a neighbor to swap.');
  }catch(err){
    console.error(err);
    setStatus('Error initializing game — lihat console untuk detail.');
  }
});

function randFruit(){
  return FRUITS[Math.floor(Math.random()*FRUITS.length)];
}

function createBoard(){
  board = [];
  for(let r=0;r<ROWS;r++){
    const row = [];
    for(let c=0;c<COLS;c++){
      row.push(randFruit());
    }
    board.push(row);
  }
  // remove any initial matches
  while(findMatches().length) collapseMatchesImmediate();
}

function render(){
  boardEl.innerHTML = '';
  for(let r=0;r<ROWS;r++){
    for(let c=0;c<COLS;c++){
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.dataset.r = r;
      tile.dataset.c = c;
      tile.textContent = board[r][c] || '';
      tile.addEventListener('click', onTileClick);
      boardEl.appendChild(tile);
    }
  }
  scoreEl.textContent = score;
  movesEl.textContent = moves;
}

function onTileClick(e){
  if(isProcessing) return;
  const r = Number(e.currentTarget.dataset.r);
  const c = Number(e.currentTarget.dataset.c);
  const tile = {r,c};
  if(!selected){
    selected = tile;
    highlight(tile,true);
    return;
  }
  // if same tile, deselect
  if(selected.r===r && selected.c===c){
    highlight(selected,false);
    selected=null;return;
  }
  // must be neighbor
  if(Math.abs(selected.r-r)+Math.abs(selected.c-c)!==1){
    highlight(selected,false);
    selected = tile;
    highlight(selected,true);
    return;
  }
  // swap
  highlight(selected,false);
  swap(selected,tile);
  moves -= 1;
  updateMoves();
  isProcessing = true;
  render();
  setTimeout(()=>{
    const matches = findMatches();
    if(matches.length===0){
      // revert swap
      swap(selected,tile);
      render();
    } else {
      processMatches().then(()=>{
        isProcessing=false;
        checkGameOver();
      });
    }
    selected=null;
    isProcessing=false;
  },200);
}

function highlight(tile,on){
  const selector = `.tile[data-r="${tile.r}"][data-c="${tile.c}"]`;
  const el = document.querySelector(selector);
  if(!el) return;
  if(on) el.classList.add('dragging'); else el.classList.remove('dragging');
}

function swap(a,b){
  const tmp = board[a.r][a.c];
  board[a.r][a.c] = board[b.r][b.c];
  board[b.r][b.c] = tmp;
}

function findMatches(){
  const matches = [];
  // horiz
  for(let r=0;r<ROWS;r++){
    let start=0;
    for(let c=1;c<=COLS;c++){
      if(c<COLS && board[r][c]===board[r][start]) continue;
      const len = c-start;
      if(board[r][start] && len>=3){
        for(let k=start;k<c;k++) matches.push({r,c:k});
      }
      start=c;
    }
  }
  // vert
  for(let c=0;c<COLS;c++){
    let start=0;
    for(let r=1;r<=ROWS;r++){
      if(r<ROWS && board[r][c]===board[start][c]) continue;
      const len = r-start;
      if(board[start][c] && len>=3){
        for(let k=start;k<r;k++) matches.push({r:k,c});
      }
      start=r;
    }
  }
  // dedupe by key
  const map = {};
  matches.forEach(m=> map[`${m.r},${m.c}`]=m);
  return Object.values(map);
}

function collapseMatchesImmediate(){
  const matches = findMatches();
  if(matches.length===0) return 0;
  matches.forEach(m=> board[m.r][m.c]=null);
  gravity();
  return matches.length;
}

function processMatches(){
  return new Promise(resolve=>{
    const matches = findMatches();
    if(matches.length===0) return resolve();
    // animate matched tiles
    matches.forEach(m=>{
      const el = document.querySelector(`.tile[data-r="${m.r}"][data-c="${m.c}"]`);
      if(el) el.classList.add('match');
    });
    setTimeout(()=>{
      // clear
      matches.forEach(m=> board[m.r][m.c]=null);
      score += matches.length*10;
      render();
      // drop and refill
      gravity();
      // small delay then look for chain matches
      setTimeout(()=>{
        render();
        processMatches().then(resolve);
      },180);
    },360);
  });
}

function gravity(){
  for(let c=0;c<COLS;c++){
    let write = ROWS-1;
    for(let r=ROWS-1;r>=0;r--){
      if(board[r][c]!=null){
        board[write][c]=board[r][c];
        if(write!==r) board[r][c]=null;
        write--;
      }
    }
    for(let r=write;r>=0;r--) board[r][c]=randFruit();
  }
}

function updateMoves(){
  movesEl.textContent = moves;
}

function checkGameOver(){
  if(moves<=0){
    alert(`Game over! Score: ${score}`);
    return;
  }
}

// restart handler (will be wired after DOM ready)
function attachHandlers(){
  if(restartBtn) restartBtn.addEventListener('click',()=>{
    score=0;moves=MOVES_START;selected=null;isProcessing=false;createBoard();render();setStatus('Restarted');
  });
}

// attach handlers after DOM loaded
document.addEventListener('DOMContentLoaded', ()=>{
  attachHandlers();
});
