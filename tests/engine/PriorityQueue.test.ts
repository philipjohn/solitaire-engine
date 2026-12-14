
import { describe, it, expect } from 'vitest';
import { PriorityQueue } from '@/engine/legacy/utils/PriorityQueue';

describe('PriorityQueue', () => {
  describe('enqueue and dequeue', () => {
    it('should enqueue and dequeue items by priority', () => {
      const pq = new PriorityQueue<string>();
      
      pq.enqueue('low priority', 10);
      pq.enqueue('high priority', 1);
      pq.enqueue('medium priority', 5);
      
      expect(pq.dequeue()).toBe('high priority');
      expect(pq.dequeue()).toBe('medium priority');
      expect(pq.dequeue()).toBe('low priority');
    });

    it('should return null when empty', () => {
      const pq = new PriorityQueue<string>();
      expect(pq.dequeue()).toBeNull();
    });
  });

  describe('isEmpty', () => {
    it('should return true for empty queue', () => {
      const pq = new PriorityQueue<string>();
      expect(pq.isEmpty()).toBe(true);
    });

    it('should return false for non-empty queue', () => {
      const pq = new PriorityQueue<string>();
      pq.enqueue('item', 1);
      expect(pq.isEmpty()).toBe(false);
    });

    it('should return true after dequeuing all items', () => {
      const pq = new PriorityQueue<string>();
      pq.enqueue('item', 1);
      pq.dequeue();
      expect(pq.isEmpty()).toBe(true);
    });
  });

  describe('priority ordering', () => {
    it('should handle items with same priority', () => {
      const pq = new PriorityQueue<string>();
      
      pq.enqueue('first', 1);
      pq.enqueue('second', 1);
      
      // Should maintain order for same priority
      expect(pq.dequeue()).toBe('first');
      expect(pq.dequeue()).toBe('second');
    });
  });
});
