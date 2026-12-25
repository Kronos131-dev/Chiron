package com.kronos.chiron.core;

import org.springframework.transaction.support.SimpleTransactionStatus;
import org.springframework.transaction.support.TransactionCallback;
import org.springframework.transaction.support.TransactionOperations;

// WHY: une transaction ouverte pendant un appel à Google garde une connexion à la base. Ce témoin
// remplace le gestionnaire de Spring et dit, à tout moment, si une transaction est en cours.
public class TransactionsTemoin implements TransactionOperations {

    private boolean ouverte;

    public boolean ouverte() {
        return ouverte;
    }

    @Override
    public <T> T execute(TransactionCallback<T> action) {
        ouverte = true;
        try {
            return action.doInTransaction(new SimpleTransactionStatus());
        } finally {
            ouverte = false;
        }
    }
}
