import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';

export interface StringProp {
  id: string;
  value: string;
  properties: {
    length: number;
    is_palindrome: boolean;
    unique_characters: number;
    word_count: number;
    sha256_hash: string;
    character_frequency_map: Record<string, number>;
  };
  created_at: string;
}

export interface FilterProps {
  is_palindrome?: string;
  min_length?: string;
  max_length?: string;
  word_count?: string;
  contains_character?: string;
}

@Injectable()
export class StringsService {
  private strings: StringProp[] = [];

  analyzeStringValues({ value }: { value: string }) {
    if (!value) {
      throw new BadRequestException('Missing "value" field');
    }

    if (this.strings.find((s) => s.value === value)) {
      throw new ConflictException('String already exists');
    }

    const cleanValue = value.trim();
    const lowercaseValue = cleanValue.toLowerCase();

    const length = cleanValue.length;
    const is_palindrome =
      lowercaseValue === lowercaseValue.split('').reverse().join('');
    const unique_characters = new Set(cleanValue).size;
    const word_count = cleanValue.split(/\s+/).length;
    const sha256_hash = crypto
      .createHash('sha256')
      .update(cleanValue)
      .digest('hex');

    const character_frequency_map: Record<string, number> = {};
    for (const char of cleanValue) {
      character_frequency_map[char] = (character_frequency_map[char] || 0) + 1;
    }

    const analyzedString = {
      id: sha256_hash,
      value: value,
      properties: {
        length,
        is_palindrome,
        unique_characters,
        word_count,
        sha256_hash,
        character_frequency_map,
      },
      created_at: new Date().toISOString(),
    };

    this.strings.push(analyzedString);

    return analyzedString;
  }

  getAllStrings(filters: FilterProps) {
    let results = this.strings;
    if (filters.min_length && isNaN(parseInt(filters.min_length))) {
      throw new BadRequestException('min_length must be a number');
    }

    if (filters.max_length && isNaN(parseInt(filters.max_length))) {
      throw new BadRequestException('max_length must be a number');
    }

    if (filters.is_palindrome !== undefined) {
      const isPalindrome = filters.is_palindrome === 'true';
      results = results.filter(
        (s) => s.properties.is_palindrome === isPalindrome,
      );
    }

    if (filters.min_length !== undefined) {
      const minLength = parseInt(filters.min_length);
      results = results.filter((s) => s.properties.length >= minLength);
    }

    if (filters.max_length !== undefined) {
      const maxLength = parseInt(filters.max_length);
      results = results.filter((s) => s.properties.length <= maxLength);
    }

    if (filters.word_count !== undefined) {
      const wordCount = parseInt(filters.word_count);
      results = results.filter((s) => s.properties.word_count === wordCount);
    }

    if (filters.contains_character !== undefined) {
      const char = filters.contains_character.toLowerCase();
      results = results.filter((s) => s.value.toLowerCase().includes(char));
    }

    return {
      data: results,
      count: results.length,
      filters_applied: filters,
    };
  }

  getStringByValue(string_value: string) {
    const string_id = crypto
      .createHash('sha256')
      .update(string_value.trim())
      .digest('hex');
    const string = this.strings.find((str) => str.id === string_id);
    if (!string) {
      throw new NotFoundException(`String '${string_value}' not found!`);
    }
    return string;
  }

  parseNaturalLanguageQuery(query: string) {
    const normalized = query.toLowerCase().trim();
    const filters: FilterProps = {};

    // Rule 1: Single word palindromic strings
    if (normalized.includes('palindromic')) {
      filters.is_palindrome = 'true';
    }

    // Rule 2: single word / two word / three word
    const wordMatch = normalized.match(
      /(\b\d+\b|\b(one|two|three|single)\b)\s+word/,
    );
    if (wordMatch) {
      const wordMap: any = { one: 1, two: 2, three: 3, single: 1 };
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      const value = parseInt(wordMatch[1]) || wordMap[wordMatch[2]] || 1;
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      filters.word_count = value;
    }

    // Rule 3: longer than X characters
    const longerMatch = normalized.match(/longer than (\d+)/);
    if (longerMatch) filters.min_length = String(parseInt(longerMatch[1]) + 1);

    // Rule 4: shorter than X characters
    const shorterMatch = normalized.match(/shorter than (\d+)/);
    if (shorterMatch)
      filters.max_length = String(parseInt(shorterMatch[1]) - 1);

    // Rule 5: containing letter X
    const containMatch = normalized.match(/containing (?:the letter )?([a-z])/);
    if (containMatch) filters.contains_character = containMatch[1];

    // Rule 6: contain the first vowel
    if (normalized.includes('first vowel')) filters.contains_character = 'a';

    if (Object.keys(filters).length === 0) {
      throw new Error('Unable to parse natural language query');
    }

    return {
      original: query,
      parsed_filters: filters,
    };
  }

  deleteStringFromList(string_value: string) {
    const string_id = crypto
      .createHash('sha256')
      .update(string_value.trim())
      .digest('hex');

    const string_index = this.strings.findIndex((str) => str.id === string_id);
    if (string_index === -1) {
      throw new NotFoundException('String not found!');
    }

    this.strings.splice(string_index, 1);
  }
}
