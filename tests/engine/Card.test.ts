import { describe, it, expect } from "vitest";
import { Card } from "@/engine/legacy/types/Card";
import { Ranks, Suits, Colours, Locations } from "@/engine/legacy/types/enums";

describe("Card", () => {
  describe("constructor", () => {
    it("should create a card with correct properties", () => {
      const card = new Card(Ranks.ACE, Suits.HEARTS, Locations.STOCK, 0, false);

      expect(card.rank).toBe(Ranks.ACE);
      expect(card.suit).toBe(Suits.HEARTS);
      expect(card.location).toBe(Locations.STOCK);
      expect(card.position).toBe(0);
      expect(card.faceUp).toBe(false);
    });

    it("should create a card with default values", () => {
      const card = new Card(Ranks.KING, Suits.SPADES);

      expect(card.location).toBe(Locations.STOCK);
      expect(card.position).toBe(0);
      expect(card.faceUp).toBe(false);
    });
  });

  describe("getColour", () => {
    it("should return RED for hearts", () => {
      const card = new Card(Ranks.ACE, Suits.HEARTS);
      expect(card.getColour()).toBe(Colours.RED);
      expect(card.colour).toBe(Colours.RED);
    });

    it("should return RED for diamonds", () => {
      const card = new Card(Ranks.ACE, Suits.DIAMONDS);
      expect(card.getColour()).toBe(Colours.RED);
    });

    it("should return BLACK for clubs", () => {
      const card = new Card(Ranks.ACE, Suits.CLUBS);
      expect(card.getColour()).toBe(Colours.BLACK);
    });

    it("should return BLACK for spades", () => {
      const card = new Card(Ranks.ACE, Suits.SPADES);
      expect(card.getColour()).toBe(Colours.BLACK);
    });
  });

  describe("toString", () => {
    it("should return correct string representation for Ace of Hearts", () => {
      const card = new Card(Ranks.ACE, Suits.HEARTS);
      expect(card.toString()).toBe("A♥");
    });

    it("should return correct string representation for King of Spades", () => {
      const card = new Card(Ranks.KING, Suits.SPADES);
      expect(card.toString()).toBe("K♠");
    });

    it("should return correct string representation for Ten of Diamonds", () => {
      const card = new Card(Ranks.TEN, Suits.DIAMONDS);
      expect(card.toString()).toBe("10♦");
    });
  });

  describe("fromString", () => {
    it("should create card from string representation", () => {
      const card = Card.fromString("A♥");
      expect(card.rank).toBe(Ranks.ACE);
      expect(card.suit).toBe(Suits.HEARTS);
    });

    it("should create card from string with ten", () => {
      const card = Card.fromString("10♦");
      expect(card.rank).toBe(Ranks.TEN);
      expect(card.suit).toBe(Suits.DIAMONDS);
    });

    it("should throw error for invalid string", () => {
      expect(() => Card.fromString("invalid")).toThrow(
        "Invalid card string: invalid",
      );
    });
  });

  describe("isValid", () => {
    it("should return true for valid card", () => {
      const card = new Card(Ranks.ACE, Suits.HEARTS);
      expect(card.isValid()).toBe(true);
    });
  });
});
