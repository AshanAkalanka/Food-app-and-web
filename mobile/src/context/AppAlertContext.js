import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Alert as RNAlert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { APP_FONTS } from '../theme/fonts';

const AppAlertContext = createContext({
  showAlert: () => {},
});

export const useAppAlert = () => useContext(AppAlertContext);

export const AppAlertProvider = ({ children }) => {
  const [toast, setToast] = useState(null);
  const [dialog, setDialog] = useState(null);
  const timerRef = useRef(null);

  const showAlert = useCallback((message, options = {}) => {
    if (!message) return;

    const {
      title = 'Notice',
      type = 'info',
      duration = 2600,
    } = options;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    setToast({
      title,
      message: String(message),
      type,
    });

    timerRef.current = setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, duration);
  }, []);

  useEffect(() => {
    const originalWebAlert = globalThis.alert;
    const originalNativeAlert = RNAlert.alert;

    globalThis.alert = (message) => {
      showAlert(message, { title: 'Notice', type: 'info' });
    };

    RNAlert.alert = (title, message, buttons = [{ text: 'OK' }]) => {
      const normalizedTitle = typeof title === 'string' && title.trim() ? title : 'Notice';
      const normalizedMessage = typeof message === 'string' ? message : '';
      const actionButtons = Array.isArray(buttons) ? buttons : [{ text: 'OK' }];

      if (actionButtons.length <= 1) {
        showAlert(normalizedMessage || normalizedTitle, {
          title: normalizedTitle,
          type: normalizedTitle.toLowerCase() === 'error' ? 'error' : 'info',
        });

        if (actionButtons[0]?.onPress) {
          actionButtons[0].onPress();
        }
        return;
      }

      setDialog({
        title: normalizedTitle,
        message: normalizedMessage,
        buttons: actionButtons.map((btn) => ({
          text: btn?.text || 'OK',
          style: btn?.style || 'default',
          onPress: btn?.onPress,
        })),
      });
    };

    return () => {
      globalThis.alert = originalWebAlert;
      RNAlert.alert = originalNativeAlert;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [showAlert]);

  const handleDialogAction = (button) => {
    setDialog(null);
    if (button?.onPress) {
      button.onPress();
    }
  };

  const toastTypeStyle =
    toast?.type === 'error'
      ? styles.toastError
      : toast?.type === 'success'
      ? styles.toastSuccess
      : styles.toastInfo;

  return (
    <AppAlertContext.Provider value={{ showAlert }}>
      {children}

      {toast ? (
        <View pointerEvents="none" style={styles.toastWrap}>
          <View style={[styles.toastCard, toastTypeStyle]}>
            <Text style={styles.toastTitle}>{toast.title}</Text>
            <Text style={styles.toastMessage}>{toast.message}</Text>
          </View>
        </View>
      ) : null}

      <Modal visible={!!dialog} transparent animationType="fade" onRequestClose={() => setDialog(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{dialog?.title || 'Notice'}</Text>
            {dialog?.message ? <Text style={styles.modalMessage}>{dialog.message}</Text> : null}
            <View style={styles.modalButtons}>
              {(dialog?.buttons || []).map((button, index) => (
                <Pressable
                  key={`${button.text}-${index}`}
                  onPress={() => handleDialogAction(button)}
                  style={[
                    styles.modalButton,
                    button.style === 'destructive' && styles.modalButtonDestructive,
                    button.style === 'cancel' && styles.modalButtonCancel,
                  ]}>
                  <Text
                    style={[
                      styles.modalButtonText,
                      button.style === 'destructive' && styles.modalButtonTextDestructive,
                    ]}>
                    {button.text}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </AppAlertContext.Provider>
  );
};

const styles = StyleSheet.create({
  toastWrap: {
    position: 'absolute',
    top: 16,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1000,
    paddingHorizontal: 16,
  },
  toastCard: {
    width: '100%',
    maxWidth: 520,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
  },
  toastInfo: {
    backgroundColor: '#f4f9f6',
    borderColor: '#ffb99f',
  },
  toastSuccess: {
    backgroundColor: '#eefbf1',
    borderColor: '#8bdc9a',
  },
  toastError: {
    backgroundColor: '#fef2f2',
    borderColor: '#fca5a5',
  },
  toastTitle: {
    fontFamily: APP_FONTS.bold,
    color: '#0f172a',
    fontSize: 13,
    marginBottom: 4,
  },
  toastMessage: {
    fontFamily: APP_FONTS.medium,
    color: '#334155',
    fontSize: 13,
    lineHeight: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    padding: 18,
  },
  modalTitle: {
    fontFamily: APP_FONTS.black,
    fontSize: 18,
    color: '#0f172a',
  },
  modalMessage: {
    marginTop: 8,
    fontFamily: APP_FONTS.medium,
    fontSize: 14,
    lineHeight: 21,
    color: '#334155',
  },
  modalButtons: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
  },
  modalButton: {
    minWidth: 94,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#ffffff',
  },
  modalButtonDestructive: {
    backgroundColor: '#fee2e2',
    borderColor: '#fecaca',
  },
  modalButtonText: {
    fontFamily: APP_FONTS.bold,
    color: '#0f172a',
    fontSize: 13,
  },
  modalButtonTextDestructive: {
    color: '#b91c1c',
  },
});
