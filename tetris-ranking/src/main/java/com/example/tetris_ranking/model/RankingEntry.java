package com.example.tetris_ranking.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "ranking")
public class RankingEntry {

        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;

        private String name;

        private int level;

        private int lines;

        private Instant createdAt = Instant.now();

        public RankingEntry() {
        }

        public RankingEntry(String name, int level, int lines) {
                this.name = name;
                this.level = level;
                this.lines = lines;
                this.createdAt = Instant.now();
        }

        public Long getId() {
                return id;
        }

        public String getName() {
                return name;
        }

        public void setName(String name) {
                this.name = name;
        }

        public int getLevel() {
                return level;
        }

        public void setLevel(int level) {
                this.level = level;
        }

        public int getLines() {
                return lines;
        }

        public void setLines(int lines) {
                this.lines = lines;
        }

        public Instant getCreatedAt() {
                return createdAt;
        }

        public void setCreatedAt(Instant createdAt) {
                this.createdAt = createdAt;
        }
}
