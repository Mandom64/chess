/*
    TODO: 
	   * Find a way to make this work with dragging and dropping
		 the pieces with the mouse.
	   * Put the move stuff on it's own file
	   * IsPinned()
	   * IsCheck()
	   * Promotion
	   * En passant
	   * Castling
	   * King move rules

*/
import { Letters, Numbers, PieceImages, config } from './globals.js';
import { isLowerCase, isUpperCase, isNumber, Vec2 } from './utils.js';

const MoveTypes = {
	Straight: 1,
	Diagonal: 2,
	Knight: 3,
	King: 4,
	None: 0,
};

export class Board {
	constructor(name) {
		this.name = name;
		this.square = [];
		this.rows = 8;
		this.cols = 8;
	}

	Init() {
		for (let row = 0; row < this.rows; row++) {
			this.square[row] = new Array(this.cols);
			this.square[row].fill('0');
		}
	}

	Print() {
		console.log(`=========${this.name} Board=========`);
		console.table(this.square);
	}

	Draw(canvas, ctx) {
		/* Board that shows attack squares */
		const attack = this.getAttackBoard();

		/* Square Dimensions */
		let rectW = canvas.width / this.rows;
		let rectH = canvas.height / this.cols;

		for (let row = 0; row < this.rows; row++) {
			for (let col = 0; col < this.cols; col++) {
				/* Square position inside canvas */
				let rectX = col * rectW;
				let rectY = row * rectH;

				/* Checker Pattern */
				if ((row + col) % 2 === 0) {
					ctx.fillStyle = '#FFFFFF';
				} else {
					ctx.fillStyle = '#FFE194';
				}

				/* Attack squares */
				if (config.SHOW_ATTACK_SQUARES) {
					if (attack.square[row][col] === 'b') {
						ctx.fillStyle = '#FF2C2C';
					} else if (attack.square[row][col] === 'w') {
						ctx.fillStyle = '#FF7081';
					}
				}

				/* Fills square colors */
				ctx.fillRect(rectX, rectY, rectW, rectH);

				/* Algebraic Notation */
				if (col === this.cols - 1) {
					ctx.fillStyle = '#000000';
					ctx.fillText(this.rows - row + 1, rectX, rectY);
				}
				if (row === this.rows - 1) {
					ctx.fillStyle = '#000000';
					ctx.fillText(Numbers[col], rectX, rectY + rectH);
				}

				/* Pieces */
				let PieceToDraw = PieceImages[this.square[row][col]];

				if (PieceToDraw) {
					let img = new Image();
					img.onload = function () {
						let w = rectW / img.naturalWidth;
						let h = rectH / img.naturalHeight;
						let x = rectX + w;
						let y = rectY + h;
						ctx.drawImage(img, x, y, img.width * w, img.height * h);
					};
					img.src = PieceToDraw;
				}
			}
		}
	}

	getMoveType(from, to, dir) {
		// Straight
		if (dir.row === 0 || dir.col === 0) return MoveTypes.Straight;

		// Diagonal
		if (Math.abs(dir.row) === Math.abs(dir.col)) return MoveTypes.Diagonal;

		// Knight
		let rowOffset = Math.abs(to.row - from.row);
		let colOffset = Math.abs(to.col - from.col);

		if (
			(rowOffset === 2 && colOffset === 1) ||
			(rowOffset === 1 && colOffset === 2)
		) {
			return MoveTypes.Knight;
		}

		// King

		// None
		return MoveTypes.None;
	}

	isSameColor(piece, piece2) {
		return (isLowerCase(piece) && isLowerCase(piece2)) ||
			(isUpperCase(piece) && isUpperCase(piece2))
			? true
			: false;
	}

	/* Works for straight, diagonal moves */
	isPathClear(from, to, dir) {
		let row = from.row;
		let col = from.col;
		let rowIncrement = dir.row !== 0 ? 1 : 0;
		let colIncrement = dir.col !== 0 ? 1 : 0;

		if (from.row > to.row) rowIncrement = -rowIncrement;
		if (from.col > to.col) colIncrement = -colIncrement;

		while (row !== to.row || col !== to.col) {
			row += rowIncrement;
			col += colIncrement;

			/* No check on the final square in the path, since we might want to capture it */
			if ((row !== to.row || col !== to.col) && this.square[row][col] !== '0') {
				console.log('Error: Path is blocked by ' + this.square[row][col]);
				return false;
			}
		}

		return true;
	}

	isValidInput(str) {
		if (str.length !== 4) return false;
		if (Letters[str[0]] === undefined || Letters[str[2]] === undefined)
			return false;
		if (!isNumber(str[1]) || !isNumber(str[3])) return false;

		return true;
	}

	isValidMove(from, to) {
		let dir = new Vec2(from.row - to.row, from.col - to.col);
		let piece = this.square[from.row][from.col];
		let nextSquare = this.square[to.row][to.col];

		/* Color check */
		if (nextSquare !== '0') {
			if (this.isSameColor(piece, nextSquare)) {
				console.log('Error: move is blocked by friendly piece!');
				return false;
			}
		}

		/*
		 *	Here lie all the piece constraints/rules and where
		 *	there will 100% be bugs
		 */
		switch (piece) {
			// Black Pawn
			case 'p':
				/* Forward check */
				if (dir.col === 0 && dir.row !== 0 && nextSquare === '0') {
					if (from.row == 1 && dir.row >= -2) return true; // Pawn can move 2 squares at start
					if (dir.row === -1) return true; // Pawn can only move forward
				}

				/* Diagonal check */
				if (Math.abs(dir.row) === 1 && dir.col !== 0 && nextSquare !== '0') {
					return true;
				}

				break;
			// Black Rook
			case 'r':
				/* Diagonal check */
				if (this.getMoveType(from, to, dir) === MoveTypes.Diagonal) {
					console.log('Error: Rook cannot move diagonally!');
					return false;
				}

				/* Check if there is a piece in the path */
				if (this.isPathClear(from, to, dir)) {
					console.log('Path is clear!');
					return true;
				}

				break;
			// Black Knight
			case 'n':
				if (this.getMoveType(from, to, dir) == MoveTypes.Knight) {
					console.log('Knight detected!');
					return true;
				}

				break;
			// Black Bishop
			case 'b':
				/* Straight check */
				if (this.getMoveType(from, to, dir) === MoveTypes.Straight) {
					console.log('Error: Bishop cannot move straight!');
					return false;
				}

				/* Check if there is a piece in the path */
				if (this.isPathClear(from, to, dir)) {
					console.log('Path is clear!');
					return true;
				}

				break;
			// Black Queen
			case 'q':
				/* Check for arbitrary movements */
				if (
					!(
						this.getMoveType(from, to, dir) === MoveTypes.Diagonal ||
						this.getMoveType(from, to, dir) === MoveTypes.Straight
					)
				) {
					console.log('Error: Queen cannot move in this manner!');
					return false;
				}

				/* Check if there is a piece in the path */
				if (this.isPathClear(from, to, dir)) {
					console.log('Path is clear!');
					return true;
				}

				break;
			// Black King
			case 'k':
				break;
			// White Pawn
			case 'P':
				/* Forward check */
				if (dir.col === 0 && dir.row !== 0 && nextSquare === '0') {
					if (from.row == 6 && dir.row >= -2) return true; // Pawn can move 2 squares at start
					if (dir.row === 1) return true; // Pawn can only move forward
				}

				/* Diagonal check */
				if (Math.abs(dir.row) === 1 && dir.col !== 0 && nextSquare !== '0') {
					return true;
				}

				break;
			// White Rook
			case 'R':
				/* Diagonal check */
				if (this.getMoveType(from, to, dir) === MoveTypes.Diagonal) {
					console.log('Error: Rook cannot move diagonally!');
					return false;
				}

				/* Check if there is a piece in the path */
				if (this.isPathClear(from, to, dir)) {
					console.log('Path is clear!');
					return true;
				}

				break;
			// White Knight
			case 'N':
				if (this.getMoveType(from, to, dir) == MoveTypes.Knight) {
					console.log('Knight detected!');
					return true;
				}

				break;
			// White Bishop
			case 'B':
				/* Straight check */
				if (this.getMoveType(from, to, dir) === MoveTypes.Straight) {
					console.log('Error: Bishop cannot move straight!');
					return false;
				}

				/* Check if there is a piece in the path */
				if (this.isPathClear(from, to, dir)) {
					console.log('Path is clear!');
					return true;
				}

				break;
			// White Queen
			case 'Q':
				/* Check for arbitrary movements */
				if (
					!(
						this.getMoveType(from, to, dir) === MoveTypes.Diagonal ||
						this.getMoveType(from, to, dir) === MoveTypes.Straight
					)
				) {
					console.log('Error: Queen cannot move in this manner!');
					return false;
				}

				/* Check if there is a piece in the path */
				if (this.isPathClear(from, to, dir)) {
					console.log('Path is clear!');
					return true;
				}

				break;
			// White King
			case 'K':
				return true;
				break;
		}
		return false;
	}

	Move(str) {
		/* Check if the move string is in correct format */
		if (!this.isValidInput(str)) {
			console.log('Error: Move input is wrong!');
			return;
		}

		/*
		 *	If a square is 'c7', 'c' is the col and '7' is the row, so
		 *	i can still access the board like so 'board[row][col]'
		 */
		let from = new Vec2(parseInt(this.rows - str[1]), Letters[str[0]]);
		let to = new Vec2(parseInt(this.rows - str[3]), Letters[str[2]]);

		if (!this.isValidMove(from, to)) {
			console.log('Error: Move ' + str + ' is not valid.');
			return;
		}

		/* If the move is valid, make it */
		this.square[to.row][to.col] = this.square[from.row][from.col];
		this.square[from.row][from.col] = '0';
	}

	isInsideBoard(row, col) {
		return row >= 0 && row < this.rows && col >= 0 && col < this.cols;
	}

	/* Marks squares on the board where pieces can attack */
	getAttackBoard() {
		/* Seperate board that holds only attack squares */
		const attack = new Board('Attack');
		attack.Init();

		for (let row = 0; row < this.rows; row++) {
			for (let col = 0; col < this.cols; col++) {
				let piece = this.square[row][col];

				const knightMoves = [
					[row + 1, col - 2],
					[row + 1, col + 2],
					[row - 1, col - 2],
					[row - 1, col + 2],
					[row + 2, col - 1],
					[row + 2, col + 1],
					[row - 2, col - 1],
					[row - 2, col + 1],
				];
				
				const corners = [
					[0, 0],
					[this.rows, 0],
					[0, this.cols],
					[this.rows, this.cols],
				];

				switch (piece) {
					// Black Pawn
					case 'p':
						attack.square[row + 1][col - 1] = 'b';
						attack.square[row + 1][col + 1] = 'b';
						break;
					// Black Rook
					case 'r':
						// let tempRow = this.isInsideBoard(row + 1, 0) ? (row + 1): -1;
						// while(this.square[tempRow][0] !== '0' && this.isInsideBoard(tempRow, 0)) {
						// 	attack.square[tempRow][0] = 'b';
						// 	tempRow++;
						// }
						// break;
					// Black Knight
					case 'n':
						for (const [r, c] of knightMoves) {
							if (this.isInsideBoard(r, c)) {
								attack.square[r][c] = 'b';
							}
						}

						break;
					// Black Bishop
					case 'b':
						break;
					// Black Queen
					case 'q':
						break;
					// Black King
					case 'k':
						break;
					// White Pawn
					case 'P':
						attack.square[row - 1][col - 1] = 'w';
						attack.square[row - 1][col + 1] = 'w';
						break;
					// White Rook
					case 'R':
						break;
					// White Knight
					case 'N':
						for (const [r, c] of knightMoves) {
							if (this.isInsideBoard(r, c)) {
								attack.square[r][c] = 'w';
							}
						}
						break;
					// White Bishop
					case 'B':
						break;
					// White Queen
					case 'Q':
						break;
					// White King
					case 'K':
						break;
				}
			}
		}

		attack.Print();
		return attack;
	}
}
