package id.sarama.infoboard.data

import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.roundToInt

object ApbDesaCalculator {
    fun calculate(root: JSONObject) {
        val apb = root.optJSONObject("apbdesa") ?: JSONObject().also { root.put("apbdesa", it) }
        val incomes = apb.optJSONArray("incomes") ?: JSONArray().also { apb.put("incomes", it) }
        val expenses = apb.optJSONArray("expenses") ?: JSONArray().also { apb.put("expenses", it) }
        var totalIncome = 0L
        for (i in 0 until incomes.length()) totalIncome += incomes.optJSONObject(i)?.optLong("amount", 0L) ?: 0L
        var totalExpense = 0L
        for (i in 0 until expenses.length()) totalExpense += expenses.optJSONObject(i)?.optLong("amount", 0L) ?: 0L
        var usedPercent = 0
        for (i in 0 until expenses.length()) {
            val item = expenses.optJSONObject(i) ?: continue
            val percent = if (totalExpense <= 0L) 0 else {
                val remaining = (100 - usedPercent).coerceAtLeast(0)
                val rounded = ((item.optLong("amount", 0L).toDouble() / totalExpense.toDouble()) * 100.0).roundToInt().coerceAtLeast(0)
                if (i == expenses.length() - 1) remaining else rounded.coerceAtMost(remaining)
            }
            usedPercent += percent
            item.put("percent", percent)
        }
        val percentTotal = if (totalIncome > 0L && totalExpense > 0L) ((totalExpense.toDouble() / totalIncome.toDouble()) * 100.0).roundToInt().coerceIn(0, 999) else 0
        apb.put("calculated", JSONObject()
            .put("totalIncome", totalIncome)
            .put("totalExpense", totalExpense)
            .put("surplusDeficit", totalIncome - totalExpense)
            .put("percentTotal", percentTotal))
    }
}
