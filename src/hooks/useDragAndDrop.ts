
import { useState } from 'react';
import { SolitaireController } from '../engine';
import { Move } from '../types/Move';
import { Locations } from '../types/enums';
import { GameState } from '../types/GameState';

export const useDragAndDrop = (gameState: GameState, applyMoveWithHistory: (move: Move) => void) => {
  const [draggedCard, setDraggedCard] = useState<any>(null);

  const handleCardDragStart = (e: React.DragEvent, card: any, sourceInfo: any) => {
    console.log('Drag started:', card, sourceInfo);
    setDraggedCard({ card, sourceInfo });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleCardDrop = (e: React.DragEvent, targetInfo: any) => {
    e.preventDefault();
    console.log('Drop attempted:', draggedCard, targetInfo);
    
    if (!draggedCard) return;

    try {
      const legalMoves = SolitaireController.getLegalMoves(gameState);
      const matchingMove = legalMoves.find(move => {
        return isMatchingMove(move, draggedCard, targetInfo);
      });

      if (matchingMove) {
        console.log('Applying move:', matchingMove);
        applyMoveWithHistory(matchingMove);
      } else {
        console.log('Invalid move - no legal move found for this action');
      }
    } catch (error) {
      console.error('Error applying move:', error);
    }
    
    setDraggedCard(null);
  };

  const isMatchingMove = (move: Move, draggedCard: any, targetInfo: any): boolean => {
    const { card, sourceInfo } = draggedCard;
    
    if (move.cards.length === 0 || move.cards[0].rank !== card.rank || move.cards[0].suit !== card.suit) {
      return false;
    }

    if (sourceInfo.source === 'tableau' && move.from.location !== Locations.TABLEAU) {
      return false;
    }
    if (sourceInfo.source === 'draw' && move.from.location !== Locations.DRAW) {
      return false;
    }
    if (sourceInfo.source === 'tableau' && move.from.column !== sourceInfo.column) {
      return false;
    }

    if (targetInfo.target === 'foundation') {
      const foundationLocation = getFoundationLocation(targetInfo.suit);
      return move.to.location === foundationLocation;
    }
    
    if (targetInfo.target === 'tableau') {
      return move.to.location === Locations.TABLEAU && move.to.column === targetInfo.column;
    }

    return false;
  };

  const getFoundationLocation = (suit: string): Locations => {
    switch (suit) {
      case 'HEARTS': return Locations.FOUNDATION_HEARTS;
      case 'DIAMONDS': return Locations.FOUNDATION_DIAMONDS;
      case 'CLUBS': return Locations.FOUNDATION_CLUBS;
      case 'SPADES': return Locations.FOUNDATION_SPADES;
      default: throw new Error('Invalid suit');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  return {
    handleCardDragStart,
    handleCardDrop,
    handleDragOver
  };
};
