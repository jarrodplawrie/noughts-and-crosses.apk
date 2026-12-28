package app.noughtsandcrosses.paper;

import android.content.Context;
import android.content.SharedPreferences;

/** Scores and the last opponent, kept on the phone. Each opponent has its own scores. */
final class Scores {
    static final int FRIEND = 0;

    private final SharedPreferences saved;

    Scores(Context context) {
        saved = context.getSharedPreferences("scores", Context.MODE_PRIVATE);
    }

    /** Rounds won by a mark, or drawn if the mark is {@link Game#NONE}. */
    int get(int opponent, int mark) {
        return saved.getInt(key(opponent, mark), 0);
    }

    void add(int opponent, int mark) {
        saved.edit().putInt(key(opponent, mark), get(opponent, mark) + 1).apply();
    }

    boolean any(int opponent) {
        return get(opponent, Game.NONE) + get(opponent, Game.CROSS) + get(opponent, Game.NOUGHT) > 0;
    }

    void reset(int opponent) {
        saved.edit()
                .remove(key(opponent, Game.NONE))
                .remove(key(opponent, Game.CROSS))
                .remove(key(opponent, Game.NOUGHT))
                .apply();
    }

    int opponent() {
        return saved.getInt("opponent", Computer.MEDIUM);
    }

    void setOpponent(int opponent) {
        saved.edit().putInt("opponent", opponent).apply();
    }

    private static String key(int opponent, int mark) {
        return "score_" + opponent + "_" + mark;
    }
}
